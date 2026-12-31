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
 * A link that came off begins in the world, as a free root does.
 * With unit numbers `q` of an attitude its turning velocity changes by twice the vector part
 * of `q'' q*`, and `turn` bounds twice the length of `q''` and of `q'` squared.
 *
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): forward kinematic pass propagating higher-order derivative bounds.
 */
export function boundLinks(
  chain: readonly IBoundChain[],
  interval: IAutoMovieMotionInterval,
  boxesOnly: boolean = false,
): readonly ILinkRates[] | null {
  const read = (curve: IAutoMovieStagedCurve): ICurveStretch => whole(
    curveStretch(curve, interval),
    interval,
  );
  const world: ILinkRates = {
    place: new Float64Array(5),
    turn: Float64Array.of(1, 0, 0, 0, 0),
    spin: 0,
  };
  let holder: ILinkRates = world;
  let rows: ILinkRates[] = [];
  let spinRates: Float64Array | undefined;
  for (const [index, { rig, links, curves }] of chain.entries()) {
    rows = [];
    for (const link of links) {
      const off = curves.parted?.find((one) => one.link === link);
      if (link === 0 || off) {
        const carrier: ILinkRates = off ? world : holder;
        const { place, attitude } = off ?? curves;
        const turn: Float64Array = attitudeVariation(read(attitude));
        if (turn[1] === Infinity) return null;
        rows[link] = {
          place: shiftRates(carrier, curveVariation(read(place))).place,
          turn: multiplyVariation(carrier.turn, turn),
          spin: boxesOnly
            ? 0
            : carrier.spin + carrier.turn[1]! * turn[1]! + turn[2]! - (turn[1]! * turn[1]!) / 2,
        };
        continue;
      }
      const parent: ILinkRates = rows[rig.links[link]!.parent]!;
      const count: number = rig.links[link]!.count;
      let knownRates: Float64Array | undefined;
      if (!boxesOnly && count > 0) {
        if (spinRates === undefined || spinRates.length < 2 * count)
          spinRates = new Float64Array(2 * count);
        knownRates = spinRates;
      }
      const rates = whole(
        linkRates(parent, rig, link, curves, interval, knownRates),
        interval,
      );
      rows[link] = {
        ...rates,
        spin: boxesOnly
          ? 0
          : count === 0
            ? parent.spin
            : carrySpin(parent, rig, link, curves, interval, knownRates),
      };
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
