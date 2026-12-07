import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { UP } from "../world-axes/UP";
import { EQUINE_LATERAL } from "./EQUINE_LATERAL";
import type { IEquinePitchTilt } from "./IEquinePitchTilt";

/**
 * The body's world placement: a trajectory placement turned about the body's up
 * axis by a lateral figure's heading offset, then offset and pitched by a
 * tilt in the body's own frame.
 * @returns The reader of the trajectory placement, the heading offset in
 * degrees, positive to the left, and the tilt, if any: the placement
 * unchanged without either, else a new one.
 */
export function preparePlaceEquinePitch(): (
  placement: IAutoMovieTransform,
  yaw: number,
  tilt: IEquinePitchTilt | undefined,
) => IAutoMovieTransform {
  const turnUp: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  const turnSide: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(EQUINE_LATERAL);
  return (
    placement: IAutoMovieTransform,
    yaw: number,
    tilt: IEquinePitchTilt | undefined,
  ): IAutoMovieTransform => {
    if (
      yaw === 0 &&
      (tilt === undefined ||
        (tilt.y === 0 && tilt.z === 0 && tilt.pitch === 0))
    )
      return placement;
    return {
      translation: AutoMovieEngineVector3.add(
        placement.translation,
        AutoMovieEngineQuaternion.rotateVector(placement.rotation, {
          x: 0,
          y: tilt?.y ?? 0,
          z: tilt?.z ?? 0,
        }),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(placement.rotation, turnUp(yaw)),
        turnSide((-(tilt?.pitch ?? 0) * 180) / Math.PI),
      ),
      scale: AutoMovieArchetypeFrame.UNIT,
    };
  };
}
