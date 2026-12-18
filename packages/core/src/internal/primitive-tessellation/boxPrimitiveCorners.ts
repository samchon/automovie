import type { IAutoMovieVector3 } from "@automovie/interface";

import { boxCorners } from "../vectors/vector3/boxCorners";

/** The eight corners of a box primitive, which stands about its centre. */
export function boxPrimitiveCorners(shape: {
  width: number;
  height: number;
  depth: number;
}): IAutoMovieVector3[] {
  const half: IAutoMovieVector3 = {
    x: shape.width / 2,
    y: shape.height / 2,
    z: shape.depth / 2,
  };
  return boxCorners({ x: -half.x, y: -half.y, z: -half.z }, half);
}
