import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentStair,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentFlight } from "../IEnvironmentFlight";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { sizeEnvironmentFlight } from "../sizeEnvironmentFlight";
import type { IBuildingStairPlan } from "./IBuildingStairPlan";

/**
 * Size a flight between two neighbouring storeys, and find the part of the slabs
 * between them that must be open above it.
 *
 * The ceiling stays whole over each step whose top leaves the stated headroom
 * below it, as `stairClearanceOpening` of pascalorg/editor `d1a23f1` does
 * (`packages/core/src/systems/stair/stair-clearance.ts`, MIT, Copyright (c) 2026
 * Pascal Group Inc.). Without a headroom the whole run is cut, as in
 * `prepareBuildingStair` of automovie `aae68a6b2c`.
 *
 * @param building The building.
 * @param elevations Height of each storey's floor, metres.
 * @param stair The flight.
 * @param path Where the building states it.
 * @param report Takes the findings.
 */
export function planBuildingStair(
  building: IAutoMovieEnvironmentBuilding,
  elevations: readonly number[],
  stair: IAutoMovieEnvironmentStair,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IBuildingStairPlan | null {
  const { levels } = building;
  const { run, width, headroom } = stair;
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    report(finding);
  };
  const index: number[] = (["from", "to"] as const).map((end): number => {
    const { level, room } = stair[end];
    const at: number = levels.findIndex(({ id }): boolean => id === level);
    const rooms: string[] = (levels[at]?.rooms ?? []).map(({ id }): string => id);
    if (at === -1 || !rooms.includes(room))
      refuse({
        kind: "parameter",
        axis: `${path}.${end}`,
        value: stair[end],
        reason:
          at === -1
            ? `the building has no storey "${level}"`
            : `the storey "${level}" has no room "${room}"`,
        fix: "name a room of one of its storeys",
        feasible: {
          kind: "alternatives",
          values: at === -1 ? levels.map(({ id }): string => id) : rooms,
        },
      });
    return at;
  });
  if (!refused && index[1] !== index[0]! + 1)
    refuse({
      kind: "parameter",
      axis: `${path}.to`,
      value: stair.to,
      reason: `"${stair.to.level}" is not the storey above "${stair.from.level}"`,
      fix: "state one flight for each pair of neighbouring storeys, from the lower to the upper",
    });
  const positive = (name: string, value: number): void => {
    if (
      !admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      )
    )
      refused = true;
  };
  positive("width", width);
  if (headroom !== undefined) positive("headroom", headroom);
  const runType: unknown = run.type;
  if (runType !== "between" && runType !== "going") {
    report({
      kind: "parameter",
      axis: `${path}.run.type`,
      value: runType,
      reason: `"${String(runType)}" is no run`,
      fix: 'state a run "between" two points or by its "going"',
    });
    return null;
  }
  const finite = (name: string, value: number, unit: string = "m"): boolean =>
    admitEnvironmentNumber(
      `${path}.${name}`,
      value,
      { minimum: null, maximum: null, unit },
      report,
    );
  const located: boolean[] =
    run.type === "between"
      ? [
          finite("run.from.x", run.from.x),
          finite("run.from.z", run.from.z),
          finite("run.to.x", run.to.x),
          finite("run.to.z", run.to.z),
        ]
      : [
          finite("run.from.x", run.from.x),
          finite("run.from.z", run.from.z),
          finite("run.heading", run.heading, "deg"),
        ];
  if (located.includes(false)) refused = true;
  const length: number =
    run.type === "between"
      ? Math.hypot(run.to.x - run.from.x, run.to.z - run.from.z)
      : run.going;
  if (!located.includes(false))
    positive(run.type === "between" ? "run" : "run.going", length);
  if (refused) return null;

  const lower: IAutoMovieEnvironmentLevel = levels[index[0]!]!;
  const upper: IAutoMovieEnvironmentLevel = levels[index[1]!]!;
  const floor: number = elevations[index[0]!]!;
  const rise: number = elevations[index[1]!]! - floor;
  const flight: IEnvironmentFlight | null = sizeEnvironmentFlight(
    stair.steps,
    rise,
    run.type === "between" ? { run: length } : { going: length },
    `${path}.steps`,
    report,
  );
  if (flight === null) return null;

  const angle: number =
    run.type === "between"
      ? Math.atan2(run.to.x - run.from.x, run.to.z - run.from.z)
      : run.heading * DEG2RAD;
  const x: number = Math.sin(angle);
  const z: number = Math.cos(angle);
  // A step whose top leaves the headroom below the ceiling keeps it whole. The
  // last one lies above that ceiling, so this ends before it.
  let whole: number = 0;
  if (headroom !== undefined)
    while (
      (whole + 1) * flight.riser + headroom <= lower.height + ENVIRONMENT_TOUCH
    )
      ++whole;
  if (headroom !== undefined && upper.height < headroom - ENVIRONMENT_TOUCH) {
    report({
      kind: "parameter",
      axis: `${path}.headroom`,
      value: upper.height,
      reason: `the storey "${upper.id}" is ${upper.height} m high over the last step, and ${headroom} m is asked`,
      fix: "raise that storey or ask for less",
    });
    return null;
  }
  const start: IAutoMovieEnvironmentPlanPoint = run.from;
  const at = (along: number, across: number): IAutoMoviePlanarPoint => ({
    // `+X` of a frame whose `+Z` is (x, z) is (z, -x).
    x: start.x + x * along + z * across,
    y: start.z + z * along - x * across,
  });
  const turn: IAutoMovieQuaternion = axisAngle(
    { x: 0, y: 1, z: 0 },
    angle / DEG2RAD,
  );
  const end: IAutoMoviePlanarPoint = at(flight.run, 0);
  return {
    id: stair.id,
    from: stair.from,
    to: stair.to,
    foot: of({ x: start.x, y: floor, z: start.z }, turn),
    head: of({ x: end.x, y: floor + rise, z: end.y }, turn),
    width,
    flight,
    clearance: Math.min(
      upper.height,
      ...(whole === 0 ? [] : [lower.height - whole * flight.riser]),
    ),
    plan: corridor(0),
    cut: corridor(whole * flight.going),
  };

  /** The flight's area from a distance along the run to its head. */
  function corridor(from: number): IAutoMoviePlanarPoint[] {
    return [
      at(from, -width / 2),
      at(from, width / 2),
      at(flight!.run, width / 2),
      at(flight!.run, -width / 2),
    ];
  }
}
