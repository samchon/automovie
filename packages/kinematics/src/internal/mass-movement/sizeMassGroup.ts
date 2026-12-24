import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";
import { cutLevelCurve } from "./cutLevelCurve";

/**
 * Tell how long and how fast the movement of a group is.
 *
 * Its length is the greatest height of the mass over what bears it. A mass at the height
 * of its bearers takes the distance to the nearest of them.
 */
export function sizeMassGroup(
  { phases, start, gravity, turn, set }: Pick<ILevelGroup, "phases" | "start" | "gravity" | "turn" | "set">,
): IMassSize {
  const longest: number = Math.max(
    ...phases.map(({ source: { interval } }) => interval.end - interval.start),
  );
  const ways: readonly Vector[] = phases.flatMap((
    { contacts, holds, source: { interval } },
  ) => [
    ...contacts.flatMap(({ corners }) => corners),
    ...holds.map(({ at }) => { const { x, y, z } = cutLevelCurve(at, { begin: interval.start, end: interval.end }, turn, set); return { x: x[0]!, y: y[0]!, z: z[0]! }; }),
  ]).map((bearer) => V.subtract(start.centre, bearer));
  const lever: number = Math.max(0, ...ways.map(({ y }) => Math.abs(y)));
  const beside: number = lever > 0
    ? 0
    : Math.min(Infinity, ...ways.map(V.length));
  const length: number = lever ||
    (beside < Infinity ? beside : 0) ||
    gravity * longest * longest ||
    1;
  return { length, time: gravity > 0 ? Math.sqrt(length / gravity) : longest };
}
