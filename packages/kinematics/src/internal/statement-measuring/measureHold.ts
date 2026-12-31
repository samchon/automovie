import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IAskedRange } from "./IAskedRange";
import type { IComparedRow } from "./IComparedRow";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import type { StatementAsk } from "./StatementAsk";
import { relateHold } from "./relateHold";
import { tellMeasured } from "./tellMeasured";

/**
 * One row for each direction that a relation or a goal holds, keeps or bounds.
 *
 * What is kept is measured in the pose of its moment by the same rule, and a slip counts
 * from the pose in which the surfaces began to lie on each other. At that second itself it counts
 * from the place at which they come to rest, where one is chosen. The slip of a round surface
 * is a sum over the time, so what it was at a moment is handed in with the place from which it
 * goes on. A direction that needs a pose or a slip which is not known gives no row, and that is
 * told.
 */
export function measureHold(
  scene: IMeasuringScene,
  ask: Extract<StatementAsk, { readonly type: "hold" }>,
  statement: number,
  findings: StagedFinding[],
): readonly IComparedRow[] {
  const keptValues: Map<
    IMeasuringScene,
    {
      readonly value: Float64Array | null;
      readonly findings: readonly StagedFinding[];
    }
  > = scene.heldValues?.get(ask) ?? new Map();
  const then = (moment: number): Float64Array | null => {
    const kept: IMeasuringScene | undefined = scene.kept.get(moment);
    if (kept !== undefined) {
      let cached = keptValues.get(kept);
      if (cached === undefined) {
        const ownFindings: StagedFinding[] = [];
        const measured: Float64Array | null =
          takeStaged(relateHold(kept, ask, null), ownFindings)?.value ?? null;
        cached = { value: measured, findings: ownFindings };
        keptValues.set(kept, cached);
        scene.heldValues?.set(ask, keptValues);
      }
      if (cached.findings.length > 0) findings.push(...cached.findings);
      return cached.value;
    }
    findings.push(
      tellMeasured(
        statement,
        "missing",
        `The pose at moment ${moment}`,
        `A value is kept from moment ${moment}, and the bodies there are not given, so the pose does not keep it.`,
        "Find the pose of that moment first, and hand it on.",
      ),
    );
    return null;
  };

  const rolls: ISurfacesAsk.IRolls | null = ask.surfaces?.rolls ?? null;
  const slipped = (moment: number, part: 0 | 1): number | null => {
    const known = rolls?.reference?.kept?.find((one) => one.moment === moment);
    if (known !== undefined) return known.slip[part];
    findings.push(
      tellMeasured(
        statement,
        "missing",
        `The slip at moment ${moment}`,
        `A slip is kept from moment ${moment}, and how far the surfaces had slipped there is not given, so the pose does not keep it.`,
        "Follow the movement to that moment first, and hand its slip on.",
      ),
    );
    return null;
  };
  const stood = (moment: number, axis: number, zero: number): number | null => {
    const kept: Float64Array | null = then(moment);
    return kept && kept[axis]! - zero;
  };
  const from: number = ask.surfaces?.from ?? -1;
  const begun: Float64Array | null = from < 0
    ? new Float64Array(6)
    : then(from);
  const stands: ISurfacesAsk.IStand | null = ask.surfaces?.stands ?? null;
  /** The place from which a direction counts, or `null` where it is not known. */
  const origin = (axis: number): number | null => (axis === 0 || axis === 2
    ? stands === null
      ? (begun?.[axis] ?? null)
      : stands.at[axis === 0 ? 0 : 1]
    : 0);
  const asked: readonly (IAskedRange | null)[] = ask.directions.map(
    (direction, axis: number): IAskedRange | null => {
      const zero: number | null = origin(axis);
      if (direction === null || zero === null) return null;
      if (direction.type !== "kept") return direction;
      const value: number | null = rolls !== null && (axis === 0 || axis === 2)
        ? slipped(direction.moment, axis === 0 ? 0 : 1)
        : stood(direction.moment, axis, zero);
      return value === null
        ? null
        : { least: value, most: value, leastRate: 0, mostRate: 0 };
    },
  );

  const seen: IComparison | null = takeStaged(
    relateHold(scene, ask, asked.slice(3)),
    findings,
  );
  if (seen === null) return [];
  const { value, change, drifts } = seen;
  return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap(
    (part, axis: number): readonly IComparedRow[] => {
      const range: IAskedRange | null = asked[axis]!;
      return range === null
        ? []
        : [
            {
              part,
              pair: -1,
              value: value[axis]! - origin(axis)!,
              unit: axis < 3 ? "m" : "deg",
              asked: range,
              tolerance: axis < 3 ? ask.tolerance.distance : ask.tolerance.angle,
              change: change[axis]!,
              ...(seen.active && ask.surfaces === null ? { active: seen.active } : {}),
              // The frame of a round one that comes to rest rolls on, so its place asks for no rate.
              drifts: drifts && (stands === null || stands.still || (axis !== 0 && axis !== 2)),
            },
          ];
    },
  );
}
