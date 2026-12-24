import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import { linkRates } from "../least-work/linkRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { shiftRates } from "../least-work/shiftRates";
import type { IBoundChain } from "./IBoundChain";
import type { ILinkRates } from "./ILinkRates";
import { carrySpin } from "./carrySpin";

/**
 * Bound the derivatives of the frames of all links of the last body of a chain, in the
 * world, over an interval without a knot. `null` when an attitude has no bound there, which
 * a shorter interval may have.
 *
 * One pass goes from the root outward, and a held root goes on from the link that holds it.
 * With unit numbers `q` of an attitude its turning velocity changes by twice the vector part
 * of `q'' q*`, and `turn` bounds twice the length of `q''` and of `q'` squared.
 *
 * @reference Pinocchio `b4a22836` (BSD-2-Clause),
 *   `include/pinocchio/src/algorithm/kinematics.hxx`, `ForwardKinematicSecondStep`
 *   190-242: one pass that carries derivatives of higher order. Only the order of the pass
 *   is taken, with bounds in the place of vectors.
 */
export function boundLinks(
  chain: readonly IBoundChain[],
  interval: IAutoMovieMotionInterval,
): readonly ILinkRates[] | null {
  const read = (curve: IAutoMovieStagedCurve): ICurveStretch => whole(
    curveStretch(curve, interval),
    interval,
  );
  let holder: ILinkRates = {
    place: new Float64Array(5),
    turn: Float64Array.of(1, 0, 0, 0, 0),
    spin: 0,
  };
  let rows: ILinkRates[] = [];
  for (const [index, { rig, links, curves }] of chain.entries()) {
    const turn: Float64Array = attitudeVariation(read(curves.attitude));
    if (turn[1] === Infinity) return null;
    rows = [];
    for (const link of links) {
      if (link === 0) {
        rows[link] = {
          place: shiftRates(holder, curveVariation(read(curves.place))).place, turn: multiplyVariation(holder.turn, turn),
          spin: holder.spin + holder.turn[1]! * turn[1]! + turn[2]! - (turn[1]! * turn[1]!) / 2,
        };
        continue;
      }
      const parent: ILinkRates = rows[rig.links[link]!.parent]!;
      rows[link] =
        { ...whole(linkRates(parent, rig, link, curves, interval), interval), spin: carrySpin(parent, rig, link, curves, interval) };
    }
    const next: IBoundChain | undefined = chain[index + 1];
    if (next) holder = rows[next.curves.link]!;
  }
  return rows;
}

function whole<Value>(
  value: Value | null,
  { start, end }: IAutoMovieMotionInterval,
): Value {
  if (value === null)
    throw new Error(`A curve has a knot between ${start} and ${end} s, where its times name none.`);
  return value;
}
