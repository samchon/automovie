import type { IPosedBody } from "../body-momentum/IPosedBody";
import type { IAirborneShapeKnot } from "./IAirborneShapeKnot";
import type { IAirborneShapeKnotGrid } from "./IAirborneShapeKnotGrid";
import { maximumAirborneShapeTurn } from "./maximumAirborneShapeTurn";
import type { IKnots as ITabulateAirborneShapeKnotsKnots } from "./tabulate-airborne-shape-knots/IKnots";

/**
 * Sample increasing knot seconds and their posed mass parts over a flight.
 * Parameter grid: Flight endpoints and an already validated uniform interval
 * count. The turn in radians is a shortest-arc bound on the sampled frames.
 * Infinity disables refinement.
 * Parameter maxKnots: Maximum count representable by the caller's packed table.
 * Parameter read: Pure pose evaluation at a second inside the span.
 * Returns: Fresh parallel arrays of knot seconds and poses. Every accepted pair
 * meets the turn bound when at least four uniform intervals were requested.
 * If the grid cannot advance in representable seconds or the table cannot
 * hold the required knots.
 */
export function tabulateAirborneShapeKnots(
  grid: IAirborneShapeKnotGrid,
  maxKnots: number,
  read: (
    t: number,
    uniformIndex?: number,
  ) => IPosedBody,
): ITabulateAirborneShapeKnotsKnots {
  const times: number[] = [grid.start];
  const knots: IPosedBody[] = [read(grid.start, 0)];
  const spacing: number = (grid.end - grid.start) / grid.intervals;
  const refine: boolean = grid.intervals >= 4 && grid.turn !== Infinity;
  const pending: IAirborneShapeKnot[] = [];
  for (let k: number = 1; k <= grid.intervals; ++k) {
    const end: number =
      k === grid.intervals ? grid.end : grid.start + k * spacing;
    if (end <= times[times.length - 1]! || end > grid.end)
      throw new Error(
        "A tabulated shape history needs distinct uniform knot times",
      );
    const pose: IPosedBody = read(end, k);
    if (!refine) {
      times.push(end);
      knots.push(pose);
      continue;
    }
    pending.push({ time: end, pose });
    while (pending.length !== 0) {
      const right: IAirborneShapeKnot = pending.pop()!;
      const left: number = times[times.length - 1]!;
      const angle: number = maximumAirborneShapeTurn(
        knots[knots.length - 1]!,
        right.pose,
      );
      if (angle <= grid.turn) {
        times.push(right.time);
        knots.push(right.pose);
        continue;
      }
      const available: number =
        maxKnots - knots.length - pending.length - (grid.intervals - k);
      const required: number = Math.max(2, Math.ceil(angle / grid.turn));
      if (available < 2 || required > available)
        throw new Error(
          "A tabulated shape history turn bound needs too many knots",
        );

      // A constant-speed turn needs exactly this many pieces. Divide that
      // minimum between the children, then measure each actual child turn.
      const ratio: number = Math.floor(required / 2) / required;
      const middle: number = left + (right.time - left) * ratio;
      if (middle <= left || middle >= right.time)
        throw new Error(
          `A tabulated shape history cannot resolve a ${angle} radian turn between ${left} and ${right.time} seconds (limit ${grid.turn})`,
        );
      pending.push(right, { time: middle, pose: read(middle) });
    }
  }
  return { times, knots };
}
