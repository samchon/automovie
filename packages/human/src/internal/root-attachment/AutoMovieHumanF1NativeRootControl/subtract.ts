import type { V } from "./V";

/*
 * Fresh component subtraction with unchanged arithmetic.
 */
export function subtract(a: V, b: V): V {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
