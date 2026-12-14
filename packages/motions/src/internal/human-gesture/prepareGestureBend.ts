import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_BONES_CHEST } from "../body-kinematics/HUMAN_BONES_CHEST";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { GESTURE_STRAIGHT_TRUNK as STRAIGHT } from "./GESTURE_STRAIGHT_TRUNK";
import type { IGestureStrokeBend } from "./IGestureStrokeBend";

/**
 * The bend of a posture's spine from a reference trunk, in the posture's
 * heading frame about its root. Read once on the gesture's entry.
 *
 * @param body The body.
 * @param reference Trunk joints defining the gesture's neutral placement.
 * Each omitted joint is straight.
 * @returns For the posture, the bend, or none for a straight trunk.
 */
export function prepareGestureBend(
  body: IAutoMovieMotionHumanBody,
  reference: IAutoMovieMotionHumanPosture["joints"] = STRAIGHT,
): (posture: IAutoMovieMotionHumanPosture) => IGestureStrokeBend | undefined {
  const hips: IAutoMovieMotionHumanPosture["joints"]["hips"] =
    reference.hips ?? STRAIGHT.hips;
  const spine: IAutoMovieMotionHumanPosture["joints"]["spine"] =
    reference.spine ?? STRAIGHT.spine;
  const chest: IAutoMovieMotionHumanPosture["joints"]["chest"] =
    reference.chest ?? STRAIGHT.chest;
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_CHEST);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IGestureStrokeBend | undefined => {
    const posed: IAutoMovieResolvedBone =
      trunk(posture)[AutoMovieCoreBoneIndex.chest]!;
    const straight: IAutoMovieResolvedBone = trunk(posture, {
      ...posture.joints,
      hips,
      spine,
      chest,
    })[AutoMovieCoreBoneIndex.chest]!;
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      posed.worldRotation,
      AutoMovieCoreQuaternion.inverse(straight.worldRotation),
    );
    if (
      AutoMovieCoreQuaternion.angle(
        turn,
        AutoMovieCoreQuaternion.identity(),
      ) < 1e-9 &&
      AutoMovieCoreVector3.distance(
        posed.worldPosition,
        straight.worldPosition,
      ) < 1e-9
    )
      return undefined;
    const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      humanPostureHeading(posture),
    );
    const heading: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.inverse(inverse);
    return {
      rotation: AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(inverse, turn),
        heading,
      ),
      from: AutoMovieCoreQuaternion.rotateVector(
        inverse,
        AutoMovieCoreVector3.subtract(straight.worldPosition, posture.root),
      ),
      to: AutoMovieCoreQuaternion.rotateVector(
        inverse,
        AutoMovieCoreVector3.subtract(posed.worldPosition, posture.root),
      ),
    };
  };
}
