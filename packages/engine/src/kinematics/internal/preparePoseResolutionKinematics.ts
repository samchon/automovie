import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../AutoMovieEngineDefaultJointAxes";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "./jointToQuaternionOnBasisKinematicsJointRotation";
import { normalizeJointAxesKinematics } from "./normalizeJointAxesKinematics";
import { resolvePoseBone } from "./resolvePoseBone";

/*
 * Own pure joint-composition work within one synchronous motion evaluation. Raw
 * records retain their complete original getter, validation and arithmetic
 * order. Immutable prepared rigs additionally use this reader's identity to
 * scope their genuine static-input dependency rows; this raw adapter itself
 * never certifies a mutable transform from an identity or resampled tuple.
 * Release the reader when the synchronous evaluation ends.
 */
export function preparePoseResolutionKinematics(): IAutoMoviePoseResolution {
  return { joint: READER.joint, bone: READER.bone };
}

/*
 * The factory's reader: its two methods as own data properties.
 */
const READER: IAutoMoviePoseResolution = {
  joint: (
    joint: IAutoMovieJointPose,
    axes: IAutoMovieJointAxes | undefined,
    frame: IAutoMovieRestFrame | undefined,
  ): IAutoMovieQuaternion =>
    jointToQuaternionOnBasisKinematicsJointRotation.run(
      joint,
      normalizeJointAxesKinematics(
        axes === undefined ? AutoMovieEngineDefaultJointAxes : axes,
        "jointToQuaternion axes",
      ),
      frame,
    ),
  bone: resolvePoseBone,
};
