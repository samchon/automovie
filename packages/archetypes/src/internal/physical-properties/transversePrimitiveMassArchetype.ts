import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";

/**
 * A box's central moment per unit mass about the axis across two of its
 * edges, (a² + b²) / 12. Preserve the ordinary rule; rescue only its
 * overflowing square sum.
 * Parameter a: One edge across the axis, metres.
 * Parameter b: The other edge across the axis, metres.
 * Returns: The moment per unit mass, square metres.
 */
export function transversePrimitiveMassArchetype(a: number, b: number): number {
  const ordinary: number = (a * a + b * b) / 12;
  // An infinite sum marks overflow of the squares.
  return ordinary === Infinity
    ? sumArchetypeMassArithmetic([
        productArchetypeMassArithmetic(1 / 12, a, a),
        productArchetypeMassArithmetic(1 / 12, b, b),
      ])
    : ordinary;
}
