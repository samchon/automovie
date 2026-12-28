import {
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ECHO_FLAT } from "./ECHO_FLAT";
import type { IReflector } from "./IReflector";

const { cross, dot, length, mean, subtract } = AutoMovieGeometryVector3;

/**
 * Bound the rays from an image through an opening in the plane of a face.
 *
 * Each side of the convex hull of the opening gives the plane through it and the image.
 * A side that is seen under almost no angle, or that the whole opening almost lies on, bounds nothing: its
 * plane is mostly rounding. So the bounds leave out no ray.
 *
 * @returns For each bound the depth of a place inside it, metres.
 */
export function boundBeam(
  face: Pick<IReflector, "flatten" | "depth">,
  image: IAutoMovieVector3,
  opening: readonly IAutoMovieVector3[],
): readonly ((place: IAutoMovieVector3) => number)[] {
  const hull: readonly IAutoMovieVector3[] = AutoMovieGeometryPlanarHull.prepareVertices("x", "y")(
    opening.map((place): IAutoMovieVector2 & { readonly place: IAutoMovieVector3 } =>
      ({ ...face.flatten(place), place })),
  ).map(({ place }): IAutoMovieVector3 => place);
  const middle: IAutoMovieVector3 = subtract(mean(hull), image);
  const sides: ((place: IAutoMovieVector3) => number)[] = [face.depth];
  for (const [index, corner] of hull.entries()) {
    const from: IAutoMovieVector3 = subtract(corner, image);
    const to: IAutoMovieVector3 = subtract(
      hull[(index + 1) % hull.length]!,
      image,
    );
    const across: IAutoMovieVector3 = cross(from, to);
    const area: number = length(across);
    if (!(area > SLIVER * length(from) * length(to))) continue;
    const inside: number = dot(middle, across) / area;
    if (Math.abs(inside) <= ECHO_FLAT) continue;
    const unit: number = Math.sign(inside) / area;
    sides.push((place): number => dot(subtract(place, image), across) * unit);
  }
  return sides;
}

/** Sine of an angle whose sides rounding still tells apart by far less than `ECHO_FLAT` across a hall. */
const SLIVER: number = 1e-6;
