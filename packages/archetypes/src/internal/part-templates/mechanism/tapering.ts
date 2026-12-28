import { quotient } from "../../authored-measures/quotient";
import type { PartMeasure } from "./PartMeasure";
import { minus } from "./minus";
import { plus } from "./plus";
import { product } from "./product";

/**
 * A size at one place of a thing that tapers evenly, such as the breadth of a hull toward its bow.
 *
 * @param at The place along the thing, metres.
 * @param from A place and the size there.
 * @param to Another place and the size there.
 */
export function tapering(
  at: PartMeasure,
  from: readonly [at: PartMeasure, size: PartMeasure],
  to: readonly [at: PartMeasure, size: PartMeasure],
): PartMeasure {
  const change: PartMeasure = minus(to[1], from[1]);
  const run: PartMeasure = minus(to[0], from[0]);
  const slope: PartMeasure =
    typeof change === "number" && typeof run === "number" ? change / run : quotient(change, run);
  return plus(from[1], product(minus(at, from[0]), slope));
}
