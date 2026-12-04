import type { V } from "./V";

/*
 * Existing projection onto an original frame direction.
 */
export function dot(a: V, b: V): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
