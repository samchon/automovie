import { readGjkAdjacentDouble } from "./readGjkAdjacentDouble";
import { readGjkProductError } from "./readGjkProductError";

/** Read just the upper endpoint of a product. */
export function productGjkUpper(a: number, b: number, value: number): number {
  if (a === 0 || b === 0) return 0;
  return a === 1 ||
    b === 1 ||
    a === -1 ||
    b === -1 ||
    readGjkProductError(a, b, value) <= 0
    ? value
    : readGjkAdjacentDouble(value, true);
}
