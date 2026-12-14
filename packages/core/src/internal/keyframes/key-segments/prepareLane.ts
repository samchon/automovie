import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  maxMotionKeyFraction,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { ILane } from "./ILane";
import type { ILaneInput } from "./ILaneInput";
import { extrapolateMotionKeySlope } from "./extrapolateMotionKeySlope";
import { makimaMotionKeyTangent } from "./makimaMotionKeyTangent";
import { squareMotionKeyFraction } from "./squareMotionKeyFraction";

/**
 * Prepare one lane's exact positions, slopes and one-sided key tangents.
 *
 * Pass keys take the modified Akima tangent, set to zero against the slope
 * and scaled into the Fritsch–Carlson circle α² + β² ≤ 9.
 */
export function prepareLane(
  input: ILaneInput,
  spans: readonly IMotionKeyFraction[],
): ILane {
  const positions: IMotionKeyFraction[] = input.values.map(toMotionKeyFraction);
  const slopes: IMotionKeyFraction[] = spans.map(
    (h: IMotionKeyFraction, i: number): IMotionKeyFraction =>
      input.values[i + 1] === input.values[i]
        ? MOTION_KEY_ZERO
        : divideMotionKeyFractions(
            subtractMotionKeyFractions(positions[i + 1]!, positions[i]!),
            h,
          ),
  );
  const n: number = input.values.length;
  const first: IMotionKeyFraction = slopes[0] ?? MOTION_KEY_ZERO;
  const last: IMotionKeyFraction = slopes.at(-1) ?? MOTION_KEY_ZERO;
  const before: IMotionKeyFraction = extrapolateMotionKeySlope(
    first,
    slopes[1] ?? first,
  );
  const after: IMotionKeyFraction = extrapolateMotionKeySlope(
    last,
    slopes.at(-2) ?? last,
  );
  const extended: readonly IMotionKeyFraction[] = [
    extrapolateMotionKeySlope(before, first),
    before,
    ...slopes,
    after,
    extrapolateMotionKeySlope(after, last),
  ];
  const incoming: number[] = [];
  const outgoing: number[] = [];
  for (const [k, key] of input.interpolation.entries()) {
    const tangent: number =
      key.type === "pass" && n > 1
        ? makimaMotionKeyTangent(
            extended[k]!,
            extended[k + 1]!,
            extended[k + 2]!,
            extended[k + 3]!,
          )
        : 0;
    incoming.push(key.type === "velocity" && k > 0 ? key.velocity : tangent);
    outgoing.push(
      key.type === "velocity" && k + 1 < n
        ? (key.after ?? key.velocity)
        : tangent,
    );
  }
  for (const [k, slope] of slopes.entries()) {
    const next: number = k + 1;
    const free0: boolean = input.interpolation[k]!.type === "pass";
    const free1: boolean = input.interpolation[next]!.type === "pass";
    if (!free0 && !free1) continue;
    const sign: number =
      slope.numerator > 0n ? 1 : slope.numerator < 0n ? -1 : 0;
    if (free0 && Math.sign(outgoing[k]!) !== sign) {
      incoming[k] = 0;
      outgoing[k] = 0;
    }
    if (free1 && Math.sign(incoming[next]!) !== sign) {
      incoming[next] = 0;
      outgoing[next] = 0;
    }
    if (outgoing[k] === 0 && incoming[next] === 0) continue;
    const a: IMotionKeyFraction = squareMotionKeyFraction(
      toMotionKeyFraction(outgoing[k]!),
    );
    const b: IMotionKeyFraction = squareMotionKeyFraction(
      toMotionKeyFraction(incoming[next]!),
    );
    const radius: IMotionKeyFraction = scaleMotionKeyFraction(
      squareMotionKeyFraction(slope),
      9n,
    );
    const sum: IMotionKeyFraction = addMotionKeyFractions(a, b);
    if (compareMotionKeyFractions(sum, radius) <= 0) continue;
    const limitedA: IMotionKeyFraction = free1
      ? divideMotionKeyFractions(multiplyMotionKeyFractions(a, radius), sum)
      : maxMotionKeyFraction(
          MOTION_KEY_ZERO,
          subtractMotionKeyFractions(radius, b),
        );
    const limitedB: IMotionKeyFraction = free0
      ? divideMotionKeyFractions(multiplyMotionKeyFractions(b, radius), sum)
      : maxMotionKeyFraction(
          MOTION_KEY_ZERO,
          subtractMotionKeyFractions(radius, a),
        );
    if (free0) {
      const tangent: number = sign * sqrtMotionKeyFraction(limitedA, -1);
      incoming[k] = tangent;
      outgoing[k] = tangent;
    }
    if (free1) {
      const tangent: number = sign * sqrtMotionKeyFraction(limitedB, -1);
      incoming[next] = tangent;
      outgoing[next] = tangent;
    }
  }
  return { ...input, positions, slopes, incoming, outgoing };
}
