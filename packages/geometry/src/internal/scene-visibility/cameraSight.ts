import type {
  IAutoMovieRoomVisibilityView,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { tanBinary64 } from "../binary64/binary64Operations";
import type { ISightCone } from "./ISightCone";
import { buildSightCone } from "./buildSightCone";

/** The directions that a camera's picture shows. */
export function cameraSight(view: IAutoMovieRoomVisibilityView): ISightCone {
  if (!(view.fovY > 0 && view.fovY < 180))
    throw new Error(
      `view.fovY must lie between 0 and 180 degrees, but was ${view.fovY}`,
    );
  if (!(view.aspect > 0 && Number.isFinite(view.aspect)))
    throw new Error(
      `view.aspect must be a positive finite number, but was ${view.aspect}`,
    );
  const height: number = tanBinary64((view.fovY * Math.PI) / 360);
  const width: number = height * view.aspect;
  const rotation = Q.normalize(view.rotation);
  function look(x: number, y: number): IAutoMovieVector3 {
    return Q.rotateVector(rotation, { x, y, z: -1 });
  }
  return buildSightCone(
    [
      look(-width, -height),
      look(width, -height),
      look(width, height),
      look(-width, height),
    ],
    look(0, 0),
  );
}
