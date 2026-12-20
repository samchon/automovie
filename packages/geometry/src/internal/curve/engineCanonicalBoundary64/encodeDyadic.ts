import type { CanonicalDyadic } from "./CanonicalDyadic";

export function encodeDyadic(value: CanonicalDyadic): string {
  return `d:${value.n.toString(16)}p${value.e}`;
}
