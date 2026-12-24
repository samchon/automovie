import { MODEL_BASE_UNITS } from "./MODEL_BASE_UNITS";
import { MODEL_UNIT_EXPONENTS } from "./MODEL_UNIT_EXPONENTS";

/** Exponents of a unit that the table names or that `nameUnitPowers` wrote. */
export function readUnitPowers(unit: string): readonly number[] {
  if (unit in MODEL_UNIT_EXPONENTS)
    return MODEL_UNIT_EXPONENTS[unit as keyof typeof MODEL_UNIT_EXPONENTS];
  const powers: number[] = MODEL_BASE_UNITS.map(() => 0);
  const [over, ...under] = unit.split("/");
  const add = (factor: string, sign: 1 | -1): void => {
    const [, base, power] = /^([a-z]+)(\d*)$/.exec(factor)!;
    powers[MODEL_BASE_UNITS.indexOf(base!)]! += sign * Number(power || 1);
  };
  if (over !== "1") for (const factor of over!.split("*")) add(factor, 1);
  for (const factor of under) add(factor, -1);
  return powers;
}
