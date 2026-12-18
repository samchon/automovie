import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../../body-kinematics/humanPostureHeadingAngles";

/** Hold the displayed root and attitude in the seat site's frame. */
export function prepareSeatedLeapCarriage(
  entry: IAutoMovieMotionHumanPosture,
  initial: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const relative: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareLocalPoint(initial)(
    entry.root,
  );
  const heading: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(initial.rotation),
    humanPostureHeading(entry),
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => ({
    ...entry,
    ...humanPostureHeadingAngles(AutoMovieCoreQuaternion.multiply(frame.rotation, heading)),
    root: AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(frame.rotation, relative),
    ),
  });
}
