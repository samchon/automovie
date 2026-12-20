import type { CanonicalDyadic } from "./CanonicalDyadic";
import { encodeDyadic } from "./encodeDyadic";
import { normalizeDyadic } from "./normalizeDyadic";
import { subtractDyadic } from "./subtractDyadic";

export function parseDyadic(key: string): CanonicalDyadic {
  // Affine products of normalized binary64 inputs have exponent at least
  // -2148, which bounds a key to 550 characters.
  if (key.length > 550) throw new Error("Invalid canonical dyadic phase key");
  const match: RegExpExecArray | null =
    /^d:([0-9a-f]+)p(-?(?:0|[1-9][0-9]*))$/.exec(key);
  if (!match) throw new Error("Invalid canonical dyadic phase key");
  const exponent: number = Number(match[2]);
  if (exponent < -2148 || exponent > 0)
    throw new Error(
      "Canonical dyadic exponent is outside binary64 affine phase bounds",
    );
  const value: CanonicalDyadic = normalizeDyadic(
    BigInt(`0x${match[1]}`),
    exponent,
  );
  if (
    encodeDyadic(value) !== key ||
    subtractDyadic(value, { n: 1n, e: 0 }).n > 0n
  )
    throw new Error("Noncanonical or out-of-range dyadic phase key");
  return value;
}
