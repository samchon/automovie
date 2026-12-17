import { AutoMovieCoreMath } from "@automovie/core";

import { ARCHETYPE_MASS_ARITHMETIC_NORMAL } from "./ARCHETYPE_MASS_ARITHMETIC_NORMAL";
import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";
import { addArchetypeMassArithmetic } from "./addArchetypeMassArithmetic";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";

/**
 * The convex weighted mean of finite coordinates and nonnegative weights.
 *
 * @param coordinates One finite coordinate per weight, in a common unit.
 * @param weights Nonnegative finite weights with at least one positive member.
 * @param exact Request the exact input-value mean rounded once, for
 *   relationships between independently computed means.
 * @returns The mean in the coordinates' unit, always finite.
 * @throws {Error} For missing or mismatched inputs or invalid weights or
 *   coordinates.
 */
export function meanArchetypeMassArithmetic(
  coordinates: readonly number[],
  weights: readonly number[],
  exact: boolean = false,
): number {
  if (coordinates.length !== weights.length || weights.length === 0)
    throw new Error(
      "A mass mean needs matching nonempty coordinates and weights",
    );
  let coordinateScale: number = 0;
  let weightScale: number = 0;
  for (let i: number = 0; i < weights.length; i++) {
    const coordinate: number = coordinates[i]!;
    const weight: number = weights[i]!;
    if (weight < 0)
      throw new Error(
        "A mass mean needs coordinates and nonnegative weights",
      );
    coordinateScale = Math.max(coordinateScale, Math.abs(coordinate));
    weightScale = Math.max(weightScale, weight);
  }
  if (weightScale <= 0)
    throw new Error("A mass mean needs positive total weight");
  if (coordinateScale === 0) return 0;
  if (!exact) {
    let numerator: number = 0;
    let denominator: number = 0;
    let lost: boolean = false;
    for (let i: number = 0; i < weights.length; i++) {
      const weight: number = weights[i]! / weightScale;
      const coordinate: number = coordinates[i]! / coordinateScale;
      const term: number = weight * coordinate;
      lost ||=
        (weights[i] !== 0 && weight < ARCHETYPE_MASS_ARITHMETIC_NORMAL) ||
        (coordinates[i] !== 0 &&
          Math.abs(coordinate) < ARCHETYPE_MASS_ARITHMETIC_NORMAL) ||
        (weight !== 0 &&
          coordinate !== 0 &&
          Math.abs(term) < ARCHETYPE_MASS_ARITHMETIC_NORMAL);
      numerator += term;
      denominator += weight;
    }
    if (!lost) return coordinateScale * (numerator / denominator);
  }
  const products: IArchetypeMassArithmeticDyadic[] = coordinates.map(
    (coordinate: number, i: number): IArchetypeMassArithmeticDyadic =>
      multiplyArchetypeMassArithmetic(
        [coordinate, weights[i]!],
        AutoMovieCoreMath.decomposeFiniteBinary64,
      ),
  );
  return quotientArchetypeMassArithmetic(
    addArchetypeMassArithmetic(products),
    addArchetypeMassArithmetic(
      weights.map(AutoMovieCoreMath.decomposeFiniteBinary64),
    ),
  );
}
