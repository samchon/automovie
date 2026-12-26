import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { barLength } from "./barLength";

/** The sizes of a part that is one straight cell or one round wall. */
export function detailCell<D extends string>(
  { shape }: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>,
): IDetailForm.ICell<D> | undefined {
  if (shape.type === "box")
    return { size: { x: shape.width, y: shape.height, z: shape.depth } };
  if (shape.type === "cylinder") return { size: round(shape.radius, shape.height) };
  if (shape.type === "sphere") return { size: round(shape.radius, scaled(2, shape.radius)) };
  if (shape.type === "ellipsoid") {
    const { x, y, z } = shape.radii;
    return { size: { x: scaled(2, x), y: scaled(2, y), z: scaled(2, z) } };
  }
  if (shape.type === "tube") {
    const [first, ...others] = shape.stations;
    const { y, outer, inner } = first!;
    const top = shape.stations.at(-1)!.y;
    const widest = others.reduce<IDetailForm.Length<D>>(
      (left, station) => ({ operator: "max", left, right: station.outer }), outer);
    return {
      size: round(widest, y === 0 ? top : difference(top, y)),
      middle: scaled(0.5, y === 0 ? top : sum(y, top)),
      ...(inner === undefined ? {} : { bore: inner }),
    };
  }
  if (shape.type !== "plate" && shape.type !== "strut") return undefined;
  const length = barLength<D>(shape);
  if (length === undefined) return undefined;
  if (shape.type === "plate")
    return { size: { x: shape.width, y: shape.thickness, z: length } };
  // Other fields move an end to where the compiler finds it.
  const { radius, section } = shape;
  if (shape.length || shape.clear || shape.rim) return undefined;
  if (section !== undefined)
    return { size: { x: section.width, y: length, z: section.depth } };
  // A bar's radius may also be what a stated mass leaves.
  if (radius === undefined || typeof radius === "object" && "density" in radius) return undefined;
  return { size: round(radius, shape.round ? sum(length, scaled(2, radius)) : length) };
}

function round<D extends string>(
  radius: IDetailForm.Length<D>,
  y: IDetailForm.Length<D>,
): IDetailForm.ICell<D>["size"] {
  const across = scaled(2, radius);
  return { x: across, y, z: across };
}
