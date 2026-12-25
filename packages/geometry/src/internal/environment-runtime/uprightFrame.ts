import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Keep the turn of a frame about the vertical and drop its tilt. */
export function uprightFrame(
  { position, rotation: { y, w } }: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const length: number = hypotBinary64(y, w);
  // Half a turn about a level axis has no turn about the vertical to keep.
  return {
    position,
    rotation: length
      ? { x: 0, y: y / length, z: 0, w: w / length }
      : { x: 0, y: 0, z: 0, w: 1 },
  };
}
