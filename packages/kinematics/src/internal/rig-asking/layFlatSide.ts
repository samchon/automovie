import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICoverSide } from "./ICoverSide";
import { insideOutline } from "./insideOutline";
import { outlineDistance } from "./outlineDistance";
import { partOutline } from "./partOutline";

/**
 * Make a side of a flat face.
 *
 * A convex face is one part. Any other is parted into triangles.
 *
 * @param origin The point of the plane from which the outline is measured.
 * @param across Unit direction of the first number of the outline.
 * @param along Unit direction of the second one, square to the first.
 * @param outline Where it crosses itself, its area is what it goes around an odd number of times.
 */
export function layFlatSide(
  origin: IAutoMovieVector3,
  across: IAutoMovieVector3,
  along: IAutoMovieVector3,
  outline: readonly Point[],
): ICoverSide {
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    across,
    along,
  );
  const bends: readonly number[] = outline.map(([bx, bz], index) => {
    const [ax, az]: Point = outline[(index + outline.length - 1) % outline.length]!;
    const [cx, cz]: Point = outline[(index + 1) % outline.length]!;
    return (bx - ax) * (cz - bz) - (bz - az) * (cx - bx);
  });
  if (bends.every((bend) => bend >= 0) || bends.every((bend) => bend <= 0))
    return { parts: [distanceFrom(outline)], sunk: null, above: null };
  return {
    parts: partOutline(outline).map(distanceFrom),
    sunk: null,
    above: (corners, closed) => {
      const laid: readonly (readonly [number, number, number])[] = corners.map(
        layDown,
      );
      if (
        !insideOutline(laid.map(([x, z]) => [x, z] as const), closed, outline)
      )
        return null;
      return laid.reduce(
        (most, [, , height]) => Math.max(most, Math.abs(height)),
        0,
      );
    },
  };

  function distanceFrom(
    region: readonly Point[],
  ): (
    point: IAutoMovieVector3,
  ) => number {
    return (point) => {
      const [x, z, height] = layDown(point);
      return AutoMovieGeometryMath.hypot(
        height,
        outlineDistance([x, z], region),
      );
    };
  }

  /** Both numbers in the plane, then the height over it. */
  function layDown(
    point: IAutoMovieVector3,
  ): readonly [number, number, number] {
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      point,
      origin,
    );
    return [
      AutoMovieGeometryVector3.dot(way, across),
      AutoMovieGeometryVector3.dot(way, along),
      AutoMovieGeometryVector3.dot(way, normal),
    ];
  }
}

type Point = readonly [number, number];
