import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import type { ITimed } from "../leg-solving/ITimed";
import { fitSpanRates } from "../span-correcting/fitSpanRates";
import type { IDeparting } from "./IDeparting";
import type { prepareDeparture } from "./prepareDeparture";

/**
 * Write the changes of the joints that kept the held links in place in the
 * search. A root shift alone would move those links when the way is played.
 * Read all joints together. Clamp the two end rates to zero and halve only
 * the pieces that miss a quarter probe. Reject an unreachable candidate
 * instead of laying a root shift without its compensating joints.
 */
export function followDeparture(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
  { follow }: IDeparting,
  curves: readonly IAutoMovieStagedCurve[],
  followed: ReturnType<typeof prepareDeparture>["followed"],
  tolerance: ITimed["staging"]["staging"]["tolerance"],
): readonly IAutoMovieStagedCurve[] | null {
  if (follow.length === 0) return [];
  // Each curve has knots of its own, and one that stands has two, so every one of them is read.
  const times = [...new Set(curves.flatMap((curve) => Array.from(curve.times)))].sort((a, b) => a - b);
  const known = new Map<number, Float64Array>();
  const ends = new Float64Array(follow.length);
  known.set(times[0]!, ends);
  known.set(times.at(-1)!, ends);
  const read = (second: number) => {
    const before = known.get(second);
    if (before) return before;
    const offsets = followed(
      second,
      Float64Array.from(
        curves,
        (curve) => readKnot.scalarValue(curve, second, "right"),
      ),
    );
    if (offsets) known.set(second, offsets);
    return offsets;
  };
  for (const second of times) if (!read(second)) return null;
  // The joints share the tenth reserved for rig laws. The movement's
  // contact and clearance checks still judge the resulting joint paths.
  const near = follow.map((index) =>
    (rig.coordinates[index]!.unit === "deg" ? tolerance.angle : tolerance.distance) / (10 * follow.length));
  for (;;) {
    const result = follow.map((_, index) => {
      const values = times.map((second) => known.get(second)![index]!);
      const rates = fitSpanRates(times, values, 0, 0);
      return knotCurve(
        "scalar",
        times.map((second, at) => ({
          second,
          value: [values[at]!],
          rate: [rates[at]!],
        })),
      );
    });
    const more: number[] = [];
    for (let at = 1; at < times.length; ++at) {
      const from = times[at - 1]!;
      const to = times[at]!;
      const middle = from + (to - from) / 2;
      for (const share of [0.5, 0.25, 0.75]) {
        const second = from + (to - from) * share;
        const actual = read(second);
        if (!actual) return null;
        if (result.every((curve, index) =>
          Math.abs(readKnot.scalarValue(curve, second, "right") - actual[index]!) <= near[index]!)) continue;
        if (to - from <= tolerance.time || middle <= from || middle >= to)
          return null;
        more.push(middle);
        break;
      }
    }
    if (!more.length) return result;
    for (const second of more) times.push(second);
    times.sort((a, b) => a - b);
  }
}
