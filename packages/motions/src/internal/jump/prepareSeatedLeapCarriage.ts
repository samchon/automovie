import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";

/** Hold the displayed root and attitude in the seat site's frame. */
export function prepareSeatedLeapCarriage(
  entry: IAutoMovieMotionHumanPosture,
  initial: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const relative: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(initial)(
    entry.root,
  );
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(initial.rotation),
    humanPostureHeading(entry),
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => ({
    ...entry,
    ...humanPostureHeadingAngles(AutoMovieEngineQuaternion.multiply(frame.rotation, heading)),
    root: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, relative),
    ),
  });
}
