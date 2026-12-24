import type { IAutoMovieVector3 } from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { GjkEnclosure } from "../physical-shape/gjk/GjkEnclosure";
import type { IGjkEnclosedVector } from "../physical-shape/gjk/IGjkEnclosedVector";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import { toGjkExactVector as vector } from "../physical-shape/gjk/toGjkExactVector";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { IClearanceMember } from "./IClearanceMember";
import type { IClearanceSolid } from "./IClearanceSolid";
import { boxClearance } from "./boxClearance";
import { clearanceRange } from "./clearanceRange";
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
  const members: readonly IClearanceSolid[] = moving.flatMap(({ solids }) => solids);
  const math: GjkEnclosure = new GjkEnclosure();
  let low: number = -Infinity;
  let high: number = -Infinity;
  for (const a of members) for (const b of obstacles) {
    let hit: IGjkInterval | null;
    if (gap === 0 && a.box && b.box) {
      hit = boxClearance(a.box, b.box, direction, math);
    } else {
      const range: IGjkInterval | null = clearanceRange(
        a,
        b,
        direction,
        gap,
        math,
      );
      if (!range || range[1] <= low) continue;
      hit = a.points.length === 1 && b.points.length === 1
        ? sphereClearance(a, b, direction, gap)
        : convexClearance(a, b, direction, gap, range, math);
    }
    if (!hit) continue;
    low = Math.max(low, hit[0]);
    high = Math.max(high, hit[1]);
  }
  if (high === -Infinity)
    throw new RangeError(`No supporting contact for ${
      moving.map(({ id }) => id).join(", ")} with ${JSON.stringify(against)} at ${gap} m`);
  // Check the actual rounded frame shifts against the joint contact
  // interval. A large nominal offset can swallow the entire translation.
  const delta: IAutoMovieVector3 = scale(direction, high);
  const travel: IGjkEnclosedVector = math.scale(vector(direction), [low, high]);
  for (const { id, origin } of moving) {
    const shift: IGjkEnclosedVector = math.difference(
      vector(add(origin, delta)),
      vector(origin),
    );
    const residual: number = math.normUpper(math.difference(shift, travel));
    if (residual > PLACEMENT_ACCURACY)
      throw new RangeError(`Clearance of ${id} in [${low}, ${high}] m has ${residual} m position uncertainty`);
  }
  return delta;
}
