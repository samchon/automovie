import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { rotateBetweenUnitDirections } from "../articulated-placement/rotateBetweenUnitDirections";
import type { IQuadrupedFootingPlaneFrame } from "./IQuadrupedFootingPlaneFrame";

/**
 * An authored plane's upward normal, from its rise per metre along world X
 * and Z, and the frame that turns that normal up about the plane's origin.
 */
export function frameQuadrupedFootingPlane(
  plane: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "origin" | "slope">,
): IQuadrupedFootingPlaneFrame {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: -plane.slope.x,
    y: 1,
    z: -plane.slope.z,
  });
  const rotation: IAutoMovieQuaternion = rotateBetweenUnitDirections(normal, UP);
  return {
    normal,
    frame: {
      rotation,
      translation: AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AutoMovieEngineVector3.scale(plane.origin, -1),
      ),
      scale: AutoMovieArchetypeFrame.UNIT,
    },
  };
}

/**
 * World up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
