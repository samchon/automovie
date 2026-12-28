import { MODEL_BASE_UNITS } from "./MODEL_BASE_UNITS";
import { MODEL_UNIT_EXPONENTS } from "./MODEL_UNIT_EXPONENTS";

/** Exponents of a unit that the table names or that `nameUnitPowers` wrote. */
export function readUnitPowers(unit: string): readonly number[] {
  if (unit in MODEL_UNIT_EXPONENTS)
    return MODEL_UNIT_EXPONENTS[unit as keyof typeof MODEL_UNIT_EXPONENTS];
  const powers: number[] = MODEL_BASE_UNITS.map(() => 0);
  const [over, ...under] = unit.split("/");
  const add = (factor: string, sign: 1 | -1): void => {
    const match: RegExpExecArray | null = /^([a-z]+)(\d*)$/.exec(factor);
    if (!match) throw new RangeError(`Unsupported unit factor ${factor}`);
    const base: string = match[1]!;
    const power: string = match[2]!;
    const idx: number = MODEL_BASE_UNITS.indexOf(base);
    if (idx < 0) throw new RangeError(`Unknown base unit ${base}`);
    powers[idx]! += sign * Number(power || 1);
  };
  if (over !== "1") for (const factor of over!.split("*")) add(factor, 1);
  for (const factor of under) add(factor, -1);
  return powers;
}
