import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * The value of a law's terms at known dimensions.
 *
 * A term is a coefficient times powers of its variables and a law their sum, as
 * `NomialMap.sub` of GPkit `bea1234606` (`gpkit/nomials/map.py`, `subinplace`)
 * substitutes numbers for variables. The exponent carries a regression on a
 * logarithm, as `FMCBIO` of the Forest Vegetation Simulator `5fa2d24782`
 * (`fire/base/fmcbio.f`) computes a tree's mass as `EXP(B0 + B1*LOG(D))` and a
 * part's share of it as `EXP(B0 + B1/D)`.
 *
 * @param values The dimensions the terms read, all known.
 */
export function evaluateModelLaw(
  terms: readonly IAutoMovieModelLaw.ITerm[],
  values: Readonly<Record<string, number>>,
): number {
  let sum: number = 0;
  for (const { factor, powers = {}, exponent } of terms) {
    let product: number = factor;
    for (const [name, power] of Object.entries(powers))
      if (power !== undefined)
        product *=
          typeof power === "number"
            ? values[name]! ** power
            : (values[name]! / power.per) ** power.power;
    sum +=
      exponent === undefined
        ? product
        : product * Math.exp(evaluateModelLaw(exponent, values));
  }
  return sum;
}
