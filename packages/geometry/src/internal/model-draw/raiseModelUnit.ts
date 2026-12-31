import { nameUnitPowers } from "./nameUnitPowers";
import { readUnitPowers } from "./readUnitPowers";

/** Unit of a power of a measure. A root of a unit that has none, as of a length, is told. */
export function raiseModelUnit(unit: string, exponent: number): string {
  const powers: number[] = readUnitPowers(unit).map(
    (power) => power * exponent || 0,
  );
  if (!powers.every(Number.isSafeInteger))
    throw new RangeError(`${unit} has no power of ${exponent}`);
  return nameUnitPowers(powers);
}
