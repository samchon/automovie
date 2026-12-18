import type { IAutoMovieEnvironmentLevel } from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { admitEnvironmentSpan } from "../admitEnvironmentSpan";
import { alignEnvironmentSpan } from "../alignEnvironmentSpan";
import { describeEnvironmentId } from "../describeEnvironmentId";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingOpening } from "./IBuildingOpening";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallSpan } from "./IBuildingWallSpan";
import { fillBuildingOpening } from "./fillBuildingOpening";
import { findBuildingWalls } from "./findBuildingWalls";

/**
 * Bind every opening of a storey to its wall and check that it fits there.
 *
 * The binding follows `buildingWalls` and `addBuildingOpening` of automovie
 * `aae68a6b2c` (`building-construction`). Its fit inside the wall and its overlap
 * test follow `clampDoorToWall` and `findWallChildOverlap` of pascalorg/editor
 * `d1a23f1` (`packages/core/src/building/wall-openings.ts`, MIT), except that an
 * opening stated outside its wall is refused rather than moved. Edges that only
 * meet are not an overlap.
 *
 * @param plan The storey.
 * @param spans Its walls' stretches.
 * @param level The storey as stated.
 * @param path Where the building states it.
 * @param context Reads the models and takes the findings.
 */
export function placeBuildingOpenings(
  plan: IBuildingStoreyPlan,
  spans: readonly IBuildingWallSpan[],
  level: IAutoMovieEnvironmentLevel,
  path: string,
  context: IEnvironmentDraftContext,
): IBuildingOpening[] {
  const { report } = context;
  const names: Set<string> = new Set(level.rooms.map(({ id }): string => id));
  const placed: IBuildingOpening[] = [];
  for (const opening of level.openings ?? []) {
    const { id, kind, along, fill: stated } = opening;
    const axis: string = `${path}.openings.${id}`;
    const bad: string | null = names.has(id)
      ? `the storey already has a room or opening "${id}"`
      : kind.trim() === ""
        ? "its kind is empty"
        : describeEnvironmentId(id);
    names.add(id);
    if (bad !== null)
      report({
        kind: "parameter",
        axis,
        value: id,
        reason: bad,
        fix: "give each room and opening a name of its own and each opening a kind",
      });
    const sill: number = opening.sill ?? 0;
    const numbers: boolean[] = [
      admitEnvironmentNumber(
        `${axis}.sill`,
        sill,
        { minimum: 0, maximum: null, unit: "m" },
        report,
      ),
      admitEnvironmentSpan(`${axis}.along`, along, report),
    ];
    const found: number[] = findBuildingWalls(
      plan,
      opening.wall,
      `${axis}.wall`,
      report,
    );
    if (found.length > 1)
      report({
        kind: "parameter",
        axis: `${axis}.wall`,
        value: opening.wall,
        reason: `${found.length} walls stand between those sides`,
        fix: "state the edge of the one that it goes through",
        feasible: {
          kind: "alternatives",
          values: found.map((at: number): string => plan.walls[at]!.key),
        },
      });
    const at: number | undefined = found[0];
    const wall: IBuildingWall | undefined =
      at === undefined ? undefined : plan.walls[at];
    const fill: IBuildingFill | null = fillBuildingOpening(
      stated,
      `${axis}.fill`,
      wall?.thickness ?? 0,
      context,
    );
    if (
      at === undefined ||
      wall === undefined ||
      found.length > 1 ||
      fill === null ||
      numbers.includes(false)
    )
      continue;

    const span: IBuildingWallSpan = spans[at]!;
    // The reference's +Z leaves `from`, and the wall's own points to its left.
    const turned: boolean = wall.left === opening.wall.from;
    const reach: number = alignEnvironmentSpan(along, span.length, fill.width);
    const center: number = turned ? span.length - reach : reach;
    const missing: (readonly [string, number])[] = [];
    if (span.stretch === null) missing.push(["the wall's length", fill.width]);
    else {
      const { from, to } = span.stretch;
      const ends: readonly [string, string] = turned
        ? ["end", "start"]
        : ["start", "end"];
      missing.push(
        [`the wall's ${ends[0]}`, from - (center - fill.width / 2)],
        [`the wall's ${ends[1]}`, center + fill.width / 2 - to],
      );
    }
    missing.push(["the ceiling", sill + fill.height - level.height]);
    const over: (readonly [string, number])[] = missing.filter(
      ([, length]): boolean => length > ENVIRONMENT_TOUCH,
    );
    for (const [where, length] of over)
      report({
        kind: "parameter",
        axis,
        value: length,
        reason: `the opening "${id}" reaches ${length} m beyond ${where} of the wall ${wall.key}`,
        fix: "move it, make it smaller or make the wall larger",
      });
    for (const other of placed) {
      if (other.wall !== at) continue;
      const gap: number = Math.max(
        Math.abs(other.center - center) - (other.fill.width + fill.width) / 2,
        Math.max(other.sill, sill) -
          Math.min(other.sill + other.fill.height, sill + fill.height),
      );
      if (gap < -ENVIRONMENT_TOUCH)
        report({
          kind: "parameter",
          axis,
          value: gap,
          reason: `the openings "${other.id}" and "${id}" overlap by ${-gap} m, and solid wall must part them`,
          fix: "move one of them",
        });
    }
    placed.push({
      id,
      kind,
      wall: at,
      from: opening.wall.from,
      to: opening.wall.to,
      center,
      sill,
      fill,
      frame: compose(
        span.frame,
        of(
          { x: center, y: sill, z: 0 },
          turned ? { x: 0, y: 1, z: 0, w: 0 } : identity(),
        ),
      ),
    });
  }
  return placed;
}
