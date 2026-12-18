import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * The value of a law's terms at known dimensions.
 *
 * A term is a coefficient times powers of its variables and a law their sum, as
 * `NomialMap.sub` of GPkit `bea1234606` (`gpkit/nomials/map.py`, `subinplace`)
 * substitutes numbers for variables. The exponent carries a regression on a
 * logarithm, as `FMCBIO` of the Forest Vegetation Simulator `5fa2d24782`
 * (`fire/base/fmcbio.f`) computes a tree's mass as `EXP(B0 + B1*LOG(D))` and a
 * part's share of it as `EXP(B0 + B1/D)`. A threshold multiplies the term by
 * the step `npy_heaviside(value - threshold, 0)` of NumPy `0532af47d6`
 * (`numpy/_core/src/npymath/npy_math_internal.h.src`): 1 above it, 0 at or
 * below it, and not a number for not a number.
 *
 * @param values The dimensions the terms read, all known.
 */
export function evaluateModelLaw(
  terms: readonly IAutoMovieModelLaw.ITerm[],
  values: Readonly<Record<string, number>>,
): number {
  let sum: number = 0;
  for (const {
    factor,
    powers = {},
    exponent,
    above = {},
    cosines = {},
  } of terms) {
    let step: number = 1;
    for (const [name, threshold] of Object.entries(above))
      if (threshold !== undefined) {
        const over: number = values[name]! - threshold;
        step *= Number.isNaN(over) ? NaN : over > 0 ? 1 : 0;
      }
    // A term at or below a threshold adds nothing, whatever its powers give.
    if (step === 0) continue;
    let product: number = factor * step;
    for (const [name, power] of Object.entries(powers))
      if (power !== undefined)
        product *=
          typeof power === "number"
            ? powBinary64(values[name]!, power)
            : powBinary64((values[name]! / power.per), power.power);
    for (const [name, power] of Object.entries(cosines))
      if (power !== undefined)
        product *= powBinary64(Math.cos((values[name]! * Math.PI) / 180), power);
    sum +=
      exponent === undefined
        ? product
        : product * Math.exp(evaluateModelLaw(exponent, values));
  }
  return sum;
}
