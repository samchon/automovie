import { difference } from "../../authored-measures/difference";
import { scaled } from "../../authored-measures/scaled";
import { sum } from "../../authored-measures/sum";
import type { PartMeasure } from "./PartMeasure";
import type { PartTurn } from "./PartTurn";

/**
 * Turns a stated frame on about one axis of the model by the right-hand rule, as one of several
 * equal arms stands round its hub.
 *
 * @param axis The axis of the model.
 * @param degrees How far it turns.
 * @param first The frame before that turn, exact as {@link facing} gives it.
 */
export function turning(
  axis: "x" | "y" | "z",
  degrees: PartMeasure,
  first: readonly [number, number, number, number],
): PartTurn {
  if (degrees === 0) return first;
  const sine: PartMeasure = { function: "sin", of: scaled(0.5, degrees) };
  const cosine: PartMeasure = { function: "cos", of: scaled(0.5, degrees) };
  const [x, y, z, w] = first;
  // The part of the product that the sine takes, for the axis in question.
  const crossed: readonly [number, number, number, number] = {
    x: [w, -z, y, -x] as const,
    y: [z, w, -x, -y] as const,
    z: [-y, x, w, -z] as const,
  }[axis];
  const mixed = (own: number, other: number): PartMeasure =>
    other < 0
      ? difference(scaled(own, cosine), scaled(-other, sine))
      : sum(scaled(own, cosine), scaled(other, sine));
  return [mixed(x, crossed[0]), mixed(y, crossed[1]), mixed(z, crossed[2]), mixed(w, crossed[3])];
}
