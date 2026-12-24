import type { IModelMeasure } from "./IModelMeasure";
import { MODEL_UNIT_EXPONENTS } from "./MODEL_UNIT_EXPONENTS";

/** Base units in the order of the exponents. */
const BASES: readonly string[] = ["kg", "m", "s", "degrees"];

/**
 * Unit of the product of two measures, or of their quotient: the exponents of
 * the base units add or subtract. A result that a declared unit names is given
 * that name; any other is written in base units, such as `kg/s2` for a force on
 * each metre, so that a longer formula may pass through it.
 */
export function combineModelUnits(
  left: string,
  right: string,
  operator: "*" | "/",
): NonNullable<IModelMeasure["unit"]> {
  const other: readonly number[] = read(right);
  const sum: number[] = read(left).map((power, i) =>
    operator === "*" ? power + other[i]! : power - other[i]!,
  );
  for (const [unit, powers] of Object.entries(MODEL_UNIT_EXPONENTS))
    if (powers.every((power, i) => power === sum[i])) return unit;
  const write = (sign: 1 | -1): string[] =>
    BASES.flatMap((base, i) => {
      const power: number = sign * sum[i]!;
      return power <= 0 ? [] : [power === 1 ? base : `${base}${power}`];
    });
  return [write(1).join("*") || "1", ...write(-1)].join("/");
}

/** Read the exponents of a unit this file wrote or the table names. */
function read(unit: string): readonly number[] {
  if (unit in MODEL_UNIT_EXPONENTS)
    return MODEL_UNIT_EXPONENTS[unit as keyof typeof MODEL_UNIT_EXPONENTS];
  const powers: number[] = BASES.map(() => 0);
  const [over, ...under] = unit.split("/");
  const add = (factor: string, sign: 1 | -1): void => {
    const [, base, power] = /^([a-z]+)(\d*)$/.exec(factor)!;
    powers[BASES.indexOf(base!)]! += sign * Number(power || 1);
  };
  if (over !== "1") for (const factor of over!.split("*")) add(factor, 1);
  for (const factor of under) add(factor, -1);
  return powers;
}
