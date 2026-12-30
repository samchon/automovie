import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

// Up to nine unit-bounded products enter a sum. Sixteen gives one power
// of two of headroom above the maximum term count.
const LIMIT: number = Number.MAX_VALUE / 16;

/**
 * Add one RGB term to a receiver dot product or normalized corner average.
 *
 * Keep the ordinary summation order. When a partial sum could overflow or a
 * product loses precision to underflow, retain the remaining terms exactly
 * and round once at the last contribution. Never reload a coefficient.
 */
export function accumulateIrradiance(
  sum: [number, number, number],
  exact: IMotionKeyFraction[] | undefined,
  factor: number,
  red: number,
  green: number,
  blue: number,
  last: boolean,
): IMotionKeyFraction[] | undefined {
  if (exact === undefined) {
    if (factor === 0) return undefined;
    const r: number = red * factor;
    const g: number = green * factor;
    const b: number = blue * factor;
    if (ordinary(r, red) && ordinary(g, green) && ordinary(b, blue)) {
      sum[0] += r;
      sum[1] += g;
      sum[2] += b;
      return undefined;
    }
    exact = [
      toMotionKeyFraction(sum[0]),
      toMotionKeyFraction(sum[1]),
      toMotionKeyFraction(sum[2]),
    ];
  }
  const weight: IMotionKeyFraction = toMotionKeyFraction(factor);
  for (let c: number = 0; c < 3; ++c) {
    const value: number = c === 0 ? red : c === 1 ? green : blue;
    exact[c] = addMotionKeyFractions(
      exact[c]!,
      multiplyMotionKeyFractions(weight, toMotionKeyFraction(value)),
    );
    if (!last) continue;
    const rounded: number = roundMotionKeyFraction(exact[c]!);
    // An overflowing output cannot serve as a finite sample in a second sum.
    if (Math.abs(rounded) === Infinity)
      throw new RangeError("irradiance exceeds binary64 range");
    sum[c] = rounded;
  }
  return exact;
}

function ordinary(product: number, value: number): boolean {
  if (value === 0) return true;
  const magnitude: number = Math.abs(product);
  return magnitude >= MINIMUM_NORMAL_BINARY64 && magnitude <= LIMIT;
}
