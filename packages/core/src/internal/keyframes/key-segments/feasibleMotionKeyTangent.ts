import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import {
  MOTION_KEY_ZERO,
  absMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { ILane } from "./ILane";
import type { Interpolation } from "./Interpolation";

/**
 * Find the rates an authored velocity key may take so that both neighboring
 * segments stay monotone with their opposite tangents held, or `null`.
 */
export function feasibleMotionKeyTangent(
  lane: ILane,
  k: number,
  field: "velocity" | "after",
): Curve.IRange | null {
  const key: Interpolation = lane.interpolation[k]!;
  if (key.type !== "velocity") return null;
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const [index, opposite] of [
    [field === "velocity" && k > 0 ? k - 1 : -1, lane.outgoing[k - 1]],
    [
      (field === "after" || key.after === undefined) && k < lane.slopes.length
        ? k
        : -1,
      lane.incoming[k + 1],
    ],
  ] as const) {
    if (index < 0) continue;
    const signed: IMotionKeyFraction = lane.slopes[index]!;
    const negative: boolean = signed.numerator < 0n;
    const slope: IMotionKeyFraction = absMotionKeyFraction(signed);
    const held: IMotionKeyFraction = toMotionKeyFraction(
      negative ? -opposite! : opposite!,
    );
    const three: IMotionKeyFraction = scaleMotionKeyFraction(slope, 3n);
    const four: IMotionKeyFraction = scaleMotionKeyFraction(slope, 4n);
    if (held.numerator < 0n || compareMotionKeyFractions(held, four) > 0) return null;
    let from: IMotionKeyFraction = MOTION_KEY_ZERO;
    let to: IMotionKeyFraction = three;
    if (compareMotionKeyFractions(held, three) > 0) {
      const center: IMotionKeyFraction = scaleMotionKeyFraction(
        subtractMotionKeyFractions(scaleMotionKeyFraction(slope, 6n), held),
        1n,
        2n,
      );
      const radius: number = sqrtMotionKeyFraction(
        scaleMotionKeyFraction(
          multiplyMotionKeyFractions(
            held,
            subtractMotionKeyFractions(four, held),
          ),
          3n,
          4n,
        ),
        -1,
      );
      from = subtractMotionKeyFractions(center, toMotionKeyFraction(radius));
      to = addMotionKeyFractions(center, toMotionKeyFraction(radius));
    }
    low = Math.max(low, roundMotionKeyFraction(negative ? scaleMotionKeyFraction(to, -1n) : from, 1));
    high = Math.min(high, roundMotionKeyFraction(negative ? scaleMotionKeyFraction(from, -1n) : to, -1));
  }
  // Rounding the exact interval can overflow binary64.
  return low > high || Math.abs(low) === Infinity || Math.abs(high) === Infinity
    ? null
    : { low, high };
}
