import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import type { IFrameRates } from "../least-work/IFrameRates";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import { linkRates } from "../least-work/linkRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { shiftRates } from "../least-work/shiftRates";
import type { IBoundChain } from "./IBoundChain";

/**
 * Bound the derivatives of the frames of all links of the last body of a chain, in the
 * world, over an interval without a knot. `null` when an attitude has no bound there, which
 * a shorter interval may have.
 *
 * One pass goes from the root outward, and a held root goes on from the link that holds it.
 *
 * @reference Pinocchio `b4a22836` (BSD-2-Clause),
 *   `include/pinocchio/src/algorithm/kinematics.hxx`, `ForwardKinematicSecondStep`
 *   190-242: one pass that carries derivatives of higher order. Only the order of the pass
 *   is taken, with bounds in the place of vectors.
 */
export function boundLinks(chain: readonly IBoundChain[], interval: IAutoMovieMotionInterval): readonly IFrameRates[] | null {
  const read = (curve: IAutoMovieStagedCurve): ICurveStretch => whole(curveStretch(curve, interval), interval);
  let holder: IFrameRates = { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) };
  let rows: IFrameRates[] = [];
  for (const [index, { rig, links, curves }] of chain.entries()) {
    const turn: Float64Array = attitudeVariation(read(curves.attitude));
    if (turn[1] === Infinity) return null;
    rows = [];
    for (const link of links)
      rows[link] = link === 0
        ? { place: shiftRates(holder, curveVariation(read(curves.place))).place, turn: multiplyVariation(holder.turn, turn) }
        : whole(linkRates(rows[rig.links[link]!.parent]!, rig, link, curves, interval), interval);
    const next: IBoundChain | undefined = chain[index + 1];
    if (next) holder = rows[next.curves.link]!;
  }
  return rows;
}

function whole<Value>(value: Value | null, { start, end }: IAutoMovieMotionInterval): Value {
  if (value === null) throw new Error(`A curve has a knot between ${start} and ${end} s, where its times name none.`);
  return value;
}
