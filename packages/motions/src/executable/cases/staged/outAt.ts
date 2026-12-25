import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";

import type { sized } from "../../../internal/whole-body/sized";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * A place whose `+Z` points along a direction and whose `+Y` looks along another one, as near as the first allows.
 *
 * @param place Where it is in the axes of `from`: metres of the scene, or lengths of a body.
 * @param out Direction of `+Y`, such as that in which a site of a thing looks. Any length.
 * @param front Direction of `+Z`. Any length.
 * @param from Frame in whose axes all three are stated. The world when absent.
 */
export function outAt(place: sized.IShift, out: IAutoMovieVector3, front: IAutoMovieVector3, from: IAutoMovieFrameReference = { type: "world" }): IAutoMovieFrameOffset {
  return { type: "offset", from, by: { position: ORIGIN, rotation: AutoMovieGeometryRotationOperations.aimPlane(Z, Y, AutoMovieGeometryVector3.normalize(front), AutoMovieGeometryVector3.normalize(out), 0) }, shift: place };
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
