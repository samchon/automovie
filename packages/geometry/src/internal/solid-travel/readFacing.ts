import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { multiply, rotateVector } from "../rotation/quaternion";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import type { ITraveller } from "./ITraveller";

/**
 * Write the direction from the first solid to the second in which their gap is read, for a proof that
 * asks only for a good one.
 *
 * @param apart Origin of the second body less that of the first.
 * @returns Whether there is a reading.
 */
export function readFacing(
  own: ITraveller.ISolid,
  turnA: IAutoMovieQuaternion,
  other: ITraveller.ISolid,
  turnB: IAutoMovieQuaternion,
  apart: IAutoMovieVector3,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): boolean {
  const a: IAutoMovieVector3 = rotateVector(turnA, own.frame.position);
  const b: IAutoMovieVector3 = rotateVector(turnB, other.frame.position);
  return readSurfaceGap(
    own.body,
    { position: { x: 0, y: 0, z: 0 }, rotation: multiply(turnA, own.frame.rotation) },
    other.body,
    {
      position: { x: apart.x + b.x - a.x, y: apart.y + b.y - a.y, z: apart.z + b.z - a.z },
      rotation: multiply(turnB, other.frame.rotation),
    },
    Infinity, work, out,
  );
}
