import type { IAutoMovieVector3 } from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { IClearanceMember } from "./IClearanceMember";
import type { IClearanceSolid } from "./IClearanceSolid";
import { clearanceReach } from "./clearanceReach";
import { convexClearance } from "./convexClearance";
import { sphereClearance } from "./sphereClearance";

/**
 * Bring a group back from far along a direction to where it first keeps the gap from one
 * of the obstacles, as the shift from where it is.
 *
 * Every member moves by the same signed distance in metres. The way back meets the
 * greatest entry of all pairs first. A pair that misses supports nothing, however tall
 * it is.
 *
 * @param against What the obstacles are called in a finding.
 */
export function clearanceShift(
  moving: readonly IClearanceMember[], obstacles: readonly IClearanceSolid[],
  { toward, gap }: { readonly toward: IAutoMovieVector3; readonly gap: number }, against: unknown,
): IAutoMovieVector3 {
  const direction: IAutoMovieVector3 = normalize(toward);
  if (dot(direction, direction) <= 0)
    throw new RangeError("Clearance requires a nonzero direction");
  if (gap < 0) throw new RangeError(`Invalid clearance gap ${gap} m`);
  if (!moving.length || !obstacles.length)
    throw new RangeError("Clearance needs a moving part and a support");
  const members: readonly IClearanceSolid[] = moving.flatMap(
    ({ solids }) => solids,
  );
  let sharedWork: ISeparationWorkspace | undefined;
  let travel: number = -Infinity;
  const pairCount: number = members.length * obstacles.length;
  if (pairCount <= 4) {
    for (const a of members) for (const b of obstacles) {
      const reach: readonly [number, number] | null = clearanceReach(
        a,
        b,
        direction,
        gap,
      );
      if (reach === null || reach[1] <= travel) continue;
      let met: number | null;
      if (a.core.count === 1 && b.core.count === 1) {
        met = sphereClearance(a, b, direction, gap);
      } else {
        sharedWork ??= createSeparationWorkspace([
          ...members.map(({ core }) => core),
          ...obstacles.map(({ core }) => core),
        ]);
        met = convexClearance(a, b, direction, gap, reach, undefined, sharedWork);
      }
      if (met !== null) travel = Math.max(travel, met);
    }
  } else {
    const candidates: {
      readonly a: IClearanceSolid;
      readonly b: IClearanceSolid;
      readonly reach: readonly [number, number];
    }[] = [];
    for (const a of members) for (const b of obstacles) {
      const reach: readonly [number, number] | null = clearanceReach(
        a,
        b,
        direction,
        gap,
      );
      if (reach !== null) candidates.push({ a, b, reach });
    }
    candidates.sort((u, v): number => {
      const a: number = u.reach[1];
      const b: number = v.reach[1];
      return b < a ? -1 : b > a ? 1 : 0;
    });
    for (let i: number = 0; i < candidates.length; ++i) {
      const { a, b, reach } = candidates[i]!;
      if (reach[1] <= travel) break;
      let met: number | null;
      if (a.core.count === 1 && b.core.count === 1) {
        met = sphereClearance(a, b, direction, gap);
      } else {
        sharedWork ??= createSeparationWorkspace([
          ...members.map(({ core }) => core),
          ...obstacles.map(({ core }) => core),
        ]);
        met = convexClearance(a, b, direction, gap, reach, undefined, sharedWork);
      }
      if (met !== null && met > travel) travel = met;
    }
  }
  if (travel === -Infinity)
    throw new RangeError(`No supporting contact for ${
      moving.map(({ id }) => id).join(", ")} with ${JSON.stringify(against)} at ${gap} m`);
  // A large nominal offset can swallow the entire translation.
  const delta: IAutoMovieVector3 = scale(direction, travel);
  for (const { id, origin } of moving) {
    const rounding: number = Number.EPSILON * Math.max(
      Math.abs(travel), ...Object.values(add(origin, delta)).map(Math.abs), ...Object.values(origin).map(Math.abs),
    );
    if (rounding > PLACEMENT_ACCURACY)
      throw new RangeError(`Clearance of ${id} by ${travel} m has ${rounding} m position uncertainty`);
  }
  return delta;
}
