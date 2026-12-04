import type { V } from "./V";

/*
 * A fixed caliper-frame elliptic-radius field and its exact world gradient.
 */
export interface IField {
  /*
   * Dimensionless level.
   */
  value: (point: V) => number;
  /*
   * World gradient, per mm.
   */
  gradient: (point: V) => V;
}
