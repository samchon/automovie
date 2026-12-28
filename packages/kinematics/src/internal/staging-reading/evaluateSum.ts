import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieNumberSum } from "@automovie/interface";

/**
 * Evaluate a signed sum whose terms and factors may be deferred quantities, in written order.
 *
 * Each operand is evaluated once at its own path. Any `null` operand withholds the whole sum
 * without further evaluation so the caller's first finding stands.
 *
 * @reference [Kiwi](https://github.com/nucleic/kiwi/blob/898d5cf9aa1b3a2ffa9019feaa6f51c25feacd56/kiwi/expression.h): ordered terms.
 * @reference [WPILib](https://github.com/wpilibsuite/allwpilib/blob/ad171d1eb6e38e512bfbc71e79b4609fd1287cd0/wpimath/src/main/native/include/wpi/math/util/MathUtil.hpp): positive half-turn tie.
 */
export function evaluateSum<QuantityT>(
  value: QuantityT | IAutoMovieNumberSum<QuantityT>,
  evaluate: (
    operand: QuantityT,
    segments: readonly (string | number)[],
  ) => number | null,
  segments: readonly (string | number)[] = [],
): number | null {
  if (!isSum(value)) return evaluate(value, segments);
  let result: number | null = group(value, segments);
  if (result === null) return null;
  if (value.by) {
    for (let i: number = 0; i < value.by.length; ++i) {
      const next: number | null = group(value.by[i]!, [...segments, "by", i]);
      if (next === null) return null;
      result *= next;
    }
  }
  return result + 0;

  function group(
    { terms, factor, power, wrap }: IAutoMovieNumberSum.IGroup<QuantityT>,
    path: readonly (string | number)[],
  ): number | null {
    let total: number = 0;
    for (let t: number = 0; t < terms.length; ++t) {
      const term: IAutoMovieNumberSum.ITerm<QuantityT> = terms[t]!;
      const termPath: readonly (string | number)[] = [...path, "terms", t];
      // A deferred term may work its value out at each reading.
      const quantity: IAutoMovieNumberSum.ITerm<QuantityT>["value"] = term.value;
      let amount: number | null;
      if (isExtremum(quantity)) {
        const extremumPath: readonly (string | number)[] = [
          ...termPath,
          "value",
          "terms",
        ];
        amount = scaled(quantity.terms[0]!, [...extremumPath, 0]);
        if (amount === null) return null;
        for (let e: number = 1; e < quantity.terms.length; ++e) {
          const next: number | null = scaled(quantity.terms[e]!, [
            ...extremumPath,
            e,
          ]);
          if (next === null) return null;
          if (quantity.type === "least" ? next < amount : next > amount)
            amount = next;
        }
      } else {
        amount = evaluate(quantity, [...termPath, "value"]);
        if (amount === null) return null;
      }
      const weighted: number | null = scale(amount, term.factor, [
        ...termPath,
        "factor",
      ]);
      if (weighted === null) return null;
      total += weighted;
    }
    const scaledSum: number | null = scale(total, factor, [...path, "factor"]);
    if (scaledSum === null) return null;
    const result: number = power === undefined ? scaledSum : AutoMovieGeometryMath.pow(scaledSum, power);
    if (wrap === undefined) return result;
    const angle: number = result % 360;
    return angle <= -180 ? angle + 360 : angle > 180 ? angle - 360 : angle;
  }

  function scaled(
    { value: operand, factor }: IAutoMovieNumberSum.IScaled<QuantityT>,
    path: readonly (string | number)[],
  ): number | null {
    const plain: number | null = evaluate(operand, [...path, "value"]);
    return plain === null ? null : scale(plain, factor, [...path, "factor"]);
  }

  function scale(
    amount: number,
    factor: IAutoMovieNumberSum.ITerm<QuantityT>["factor"],
    path: readonly (string | number)[],
  ): number | null {
    if (factor === undefined) return amount;
    if (!Array.isArray(factor)) {
      const part: number | null = evaluate(factor as QuantityT, path);
      return part === null ? null : amount * part;
    }
    let result: number = amount;
    for (let i: number = 0; i < factor.length; ++i) {
      const part: number | null = evaluate(factor[i] as QuantityT, [
        ...path,
        i,
      ]);
      if (part === null) return null;
      result *= part;
    }
    return result;
  }
}

function isSum<QuantityT>(
  value: QuantityT | IAutoMovieNumberSum<QuantityT>,
): value is IAutoMovieNumberSum<QuantityT> {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    (value as { readonly type?: unknown }).type === "sum"
  );
}

function isExtremum<QuantityT>(
  value: QuantityT | IAutoMovieNumberSum.IExtremum<QuantityT>,
): value is IAutoMovieNumberSum.IExtremum<QuantityT> {
  if (typeof value !== "object" || value === null || !("type" in value))
    return false;
  const kind: unknown = (value as { readonly type?: unknown }).type;
  return kind === "least" || kind === "greatest";
}
