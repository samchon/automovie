import { MODEL_BASE_UNITS } from "./MODEL_BASE_UNITS";
import { MODEL_UNIT_EXPONENTS } from "./MODEL_UNIT_EXPONENTS";

/**
 * Name of a unit by its exponents. A unit that a declaration can name is given that
 * name; any other is written in base units, such as `kg/s2` for a force on each metre,
 * so that a longer formula may pass through it.
 */
export function nameUnitPowers(powers: readonly number[]): string {
  for (const [unit, named] of Object.entries(MODEL_UNIT_EXPONENTS))
    if (named.every((power, i) => power === powers[i])) return unit;
  const write = (sign: 1 | -1): string[] =>
    MODEL_BASE_UNITS.flatMap((base, i) => {
      const power: number = sign * powers[i]!;
      return power <= 0 ? [] : [power === 1 ? base : `${base}${power}`];
    });
  return [write(1).join("*") || "1", ...write(-1)].join("/");
}
