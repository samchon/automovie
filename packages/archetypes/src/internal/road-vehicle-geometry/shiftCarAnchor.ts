import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { combine } from "../model-laws/combine";

/** The anchor moved on by more metres along each axis, after its own offset. */
export function shiftCarAnchor(
  anchor: IAutoMovieModelAnchor,
  offset: Readonly<Partial<IAutoMovieVector3>>,
): IAutoMovieModelAnchor {
  const { x = 0, y = 0, z = 0 } = anchor.offset ?? {};
  return {
    ...anchor,
    offset: {
      x: combine([1, x], [1, offset.x ?? 0]),
      y: combine([1, y], [1, offset.y ?? 0]),
      z: combine([1, z], [1, offset.z ?? 0]),
    },
  };
}
