import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as V } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftPlane } from "./ILoftPlane";

/** The place of a part that is reflected across a plane: p - 2 n (n (p - o)). */
export function reflectAcrossPlane({ point, normal }: ILoftPlane): ILoftFrame {
  const n: AutoMovieVector3Tuple | null = V.unit(normal);
  if (!n) throw new RangeError("A plane needs a normal with a length.");
  const twice: number = 2 * V.dot(n, point);
  const axis = (k: 0 | 1 | 2): AutoMovieVector3Tuple =>
    [0, 1, 2].map(
      (a) => (a === k ? 1 : 0) - 2 * n[a]! * n[k],
    ) as AutoMovieVector3Tuple;
  return {
    axes: [axis(0), axis(1), axis(2)],
    origin: [twice * n[0], twice * n[1], twice * n[2]],
  };
}
