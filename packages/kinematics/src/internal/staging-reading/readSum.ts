import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieNumberSum } from "@automovie/interface";

/**
 * Read quantities in written order. The groups have no clock, rig or draw dependencies.
 *
 * @reference [Kiwi](https://github.com/nucleic/kiwi/blob/898d5cf9aa1b3a2ffa9019feaa6f51c25feacd56/kiwi/expression.h): ordered terms.
 * @reference [WPILib](https://github.com/wpilibsuite/allwpilib/blob/ad171d1eb6e38e512bfbc71e79b4609fd1287cd0/wpimath/src/main/native/include/wpi/math/util/MathUtil.hpp): positive half-turn tie.
 */
export function readSum(value: number | IAutoMovieNumberSum): number {
  if (typeof value === "number") return value;
  let result: number = group(value);
  if (value.by) for (const by of value.by) result *= group(by);
  return result + 0;
}

/** Scale a group after adding its terms. Half turns face the positive way. */
function group({ terms, factor, power, wrap }: IAutoMovieNumberSum.IGroup): number {
  let total: number = 0;
  for (const term of terms) {
    const { value } = term;
    let amount: number;
    if (typeof value === "number") amount = value;
    else {
      const first = value.terms[0]!;
      amount = scale(first.value, first.factor);
      for (let index = 1; index < value.terms.length; ++index) {
        const other = value.terms[index]!;
        const next: number = scale(other.value, other.factor);
        if (value.type === "least" ? next < amount : next > amount)
          amount = next;
      }
    }
    total += scale(amount, term.factor);
  }
  const scaled: number = scale(total, factor);
  const result: number = power === undefined ? scaled : AutoMovieGeometryMath.pow(scaled, power);
  if (wrap === undefined) return result;
  const angle: number = result % 360;
  return angle <= -180 ? angle + 360 : angle > 180 ? angle - 360 : angle;
}

/** Preserve the stated multiplication order, including the sign. */
function scale(
  value: number,
  factor: IAutoMovieNumberSum.ITerm["factor"],
): number {
  if (factor === undefined) return value;
  if (typeof factor === "number") return value * factor;
  for (const part of factor) value *= part;
  return value;
}
