import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieMotionHumanGrip } from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";

import type { IGrip as IAquaticPropGrip } from "./IGrip";
import type { IContact as IAquaticPropContact } from "./IContact";

/**
 * Pair the prepared round-handle grip with the crew posture's bend hint.
 */
export function prepareGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAquaticPropGrip {
  const grip = AutoMovieMotionHumanGrip.prepareCylinder(body, side);
  const bend: IAutoMovieVector3 = {
    x: side === "left" ? 0.24 : -0.24,
    y: -0.22,
    z: -0.14,
  };
  function wrist(
    handle: IAquaticPropContact["world"],
    slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
  ): IAutoMovieMotionHumanGrip.ICylinderTarget {
    return grip(handle.translation, handle.rotation, slide);
  }
  return {
    wrist,
    hold(posture, handle, slide) {
      const goal: IAutoMovieMotionHumanGrip.ICylinderTarget = wrist(
        handle,
        slide,
      );
      return {
        ...goal,
        bend: AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(posture),
            bend,
          ),
        ),
      };
    },
  };
}
