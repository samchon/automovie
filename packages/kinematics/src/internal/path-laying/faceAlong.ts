import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurveState } from "./ICurveState";
import type { IFollower } from "./IFollower";
import type { IHeading } from "./IHeading";
import { faceFrame } from "./faceFrame";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The attitude with its forward axis along a way and its upright axis nearest to the up
 * direction of the way, with its rate from the bend of the way.
 *
 * @param at The parameter of the way at this place.
 * @param toward A parameter in the piece that is read.
 * @returns The attitude with its upright axis, or `null` when the way runs along its up
 *   direction, so that no axis is nearest to it.
 */
export function faceAlong(
  { ahead, change }: IHeading,
  at: number,
  toward: number,
  { own, up }: Pick<IFollower, "own" | "up">,
): (ICurveState & { readonly upright: IAutoMovieVector3 }) | null {
  const V = AutoMovieGeometryVector3;
  const { direction, change: tilt } = up?.read(at, toward) ??
    { direction: UP, change: STILL };
  const level: IAutoMovieVector3 = V.cross(direction, ahead);
  const width: number = V.length(level);
  if (width === 0) return null;
  const left: IAutoMovieVector3 = V.scale(level, 1 / width);
  const upright: IAutoMovieVector3 = V.cross(ahead, left);
  const leaning: IAutoMovieVector3 = V.add(
    V.cross(tilt, ahead),
    V.cross(direction, change),
  );
  const leftChange: IAutoMovieVector3 = V.scale(
    V.subtract(leaning, V.scale(left, V.dot(left, leaning))),
    1 / width,
  );
  const uprightChange: IAutoMovieVector3 = V.add(
    V.cross(change, left),
    V.cross(ahead, leftChange),
  );
  return { ...faceFrame(ahead, change, upright, uprightChange, own), upright };
}
