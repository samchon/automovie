import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionContactFreedom as Freedom,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IContactTurn } from "./IContactTurn";

/**
 * Read the turn that a contact freedom leaves open, null for a freedom that no law covers.
 *
 * A turn without declared ends may go round more than once.
 *
 * @reference `IAutoMovieMotionContactFreedom`
 */
export function contactTurn(freedom: Freedom): IContactTurn | null {
  if (freedom.type === "fixed")
    return { axis: { x: 0, y: 1, z: 0 }, from: 0, to: 0, bias: 0 };
  let axis: Vector;
  let from: number = -Infinity;
  let to: number = Infinity;
  let bias: number | undefined;
  if (freedom.type === "sphere" && !freedom.round) axis = freedom.normal;
  else if (freedom.type === "cylinder" && !freedom.slide) axis = freedom.axis;
  else if (freedom.type === "slab" && !freedom.of) {
    axis = freedom.normal;
    if (freedom.turn) ({ from, to } = freedom.turn);
    bias = freedom.bias;
  } else return null;
  const length: number = V.length(axis);
  bias ??= Math.min(Math.max(0, from), to);
  return length > 0 && length < Infinity && from <= bias && bias <= to
    ? { axis: V.scale(axis, 1 / length), from, to, bias }
    : null;
}
