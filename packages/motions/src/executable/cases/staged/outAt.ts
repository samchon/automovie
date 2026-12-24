import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";

import type { sized } from "../../../internal/whole-body/sized";

/**
 * A place whose `+Z` points along a direction and whose `+Y` looks along another one, as near as the first allows.
 *
 * @param place Where it is in the axes of `from`: metres of the scene, or lengths of a body.
 * @param out Direction of `+Y`, such as that in which a site of a thing looks. Any length.
 * @param front Direction of `+Z`. Any length.
 * @param from Frame in whose axes all three are stated. The world when absent.
 */
export function outAt(place: sized.IShift, out: IAutoMovieVector3, front: IAutoMovieVector3, from: IAutoMovieFrameReference = { type: "world" }): IAutoMovieFrameOffset {
  return { type: "offset", from, by: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryRotationOperations.aimPlane(Z, Y, unit(front), unit(out), 0) }, shift: place };
}

function unit({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(x, y, z);
  return { x: x / length, y: y / length, z: z / length };
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
