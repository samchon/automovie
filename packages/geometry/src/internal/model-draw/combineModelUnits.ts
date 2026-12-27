import { nameUnitPowers } from "./nameUnitPowers";
import { readUnitPowers } from "./readUnitPowers";

/**
 * Unit of the product of two measures, or of their quotient: the exponents of
 * the base units add or subtract.
 */
export function combineModelUnits(
  left: string,
  right: string,
  operator: "*" | "/",
): string {
  const other: readonly number[] = readUnitPowers(right);
  return nameUnitPowers(
    readUnitPowers(left).map((power, i) =>
      operator === "*" ? power + other[i]! : power - other[i]!,
    ),
  );
}
