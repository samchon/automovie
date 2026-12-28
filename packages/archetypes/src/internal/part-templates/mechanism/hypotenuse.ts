import type { PartMeasure } from "./PartMeasure";
import { plus } from "./plus";
import { product } from "./product";

/** The straight distance that two lengths square to each other cover together, metres. */
export function hypotenuse(along: PartMeasure, across: PartMeasure): PartMeasure {
  const square: PartMeasure = plus(product(along, along), product(across, across));
  return typeof square === "number" ? Math.sqrt(square) : { function: "sqrt", of: square };
}
