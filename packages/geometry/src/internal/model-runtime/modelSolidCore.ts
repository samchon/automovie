import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity, of } from "../rigid-transforms/transform";

/** The corners of a placed solid, metres, and the radius by which it is wider than their hull. */
export function modelSolidCore(
  shape: IAutoMoviePhysicalShape,
  delta: IAutoMovieTransform = identity(),
): { readonly points: readonly IAutoMovieVector3[]; readonly radius: number } {
  const frame = compose(
    delta,
    of(shape.transform.position, shape.transform.rotation),
  );
  const point = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  switch (shape.kind) {
    case "sphere":
      return { points: [frame.translation], radius: shape.radius };
    case "capsule":
      return {
        points: [
          point({ x: 0, y: -shape.halfLength, z: 0 }),
          point({ x: 0, y: shape.halfLength, z: 0 }),
        ],
        radius: shape.radius,
      };
    case "box":
      return {
        points: Array.from(
          { length: 8 },
          (_: unknown, i: number): IAutoMovieVector3 =>
            point(readPhysicalBoxCorner(shape.halfExtents, i)),
        ),
        radius: 0,
      };
    case "hull":
      return { points: shape.points.map(point), radius: 0 };
  }
}
