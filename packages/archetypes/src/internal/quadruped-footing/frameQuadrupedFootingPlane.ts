import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { rotateBetweenUnitDirections } from "../articulated-placement/rotateBetweenUnitDirections";
import { UP } from "../world-axes/UP";
import type { IQuadrupedFootingPlaneFrame } from "./IQuadrupedFootingPlaneFrame";

/**
 * An authored plane's upward normal, from its rise per metre along world X
 * and Z, and the frame that turns that normal up about the plane's origin.
 */
export function frameQuadrupedFootingPlane(
  plane: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "origin" | "slope">,
): IQuadrupedFootingPlaneFrame {
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({
    x: -plane.slope.x,
    y: 1,
    z: -plane.slope.z,
  });
  const rotation: IAutoMovieQuaternion = rotateBetweenUnitDirections(
    normal,
    UP,
  );
  return {
    normal,
    frame: {
      rotation,
      translation: AutoMovieCoreQuaternion.rotateVector(
        rotation,
        AutoMovieCoreVector3.scale(plane.origin, -1),
      ),
      scale: AutoMovieArchetypeFrame.UNIT,
    },
  };
}
