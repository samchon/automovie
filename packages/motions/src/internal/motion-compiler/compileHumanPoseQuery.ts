import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMoviePose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import { TRAJECTORY_STEP } from "../posture-curves/sampling/TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanColliderDistanceBody } from "../collider-distance/prepareHumanColliderDistanceBody";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";

import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/** Compile fixed inputs before any performer, support or sample is read. */
export function compileHumanPoseQuery(query: IAutoMovieMotionHumanPose.IQuery) {
  switch (query.type) {
    case "placement":
      return prepareHumanColliderPlacement;
    case "distance":
      return prepareHumanColliderDistanceBody;
    case "display":
      return prepareDisplayHumanPosture;
    case "carry":
      return prepareCarryHumanPosture(query.origin);
    case "resolve":
      return (context: IAutoMovieMotionHumanActionContext, base?: IAutoMoviePose) => {
        const resolve = prepareResolveHumanPosture(context.body);
        return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose =>
          resolve(posture, { base }).pose;
      };
    case "hips":
      return (context: IAutoMovieMotionHumanActionContext) => {
        const hips = prepareHipJoints(context.body);
        return (posture: IAutoMovieMotionHumanPosture) =>
          hips(posture.root, humanPostureHeading(posture), posture.joints.hips);
      };
    case "lower": {
      const { knee } = query;
      return (context: IAutoMovieMotionHumanActionContext) =>
        prepareLowerHumanPosture(context.body)(knee);
    }
    case "trajectory": {
      const props = query.window;
      const fixed = {
        start: props.start,
        end: props.end,
        tolerance: {
          kind: "absolute" as const,
          absolute: props.tolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        step: props.step ?? TRAJECTORY_STEP,
        ...(props.marks === undefined ? {} : { marks: props.marks }),
        ...(props.breaks === undefined ? {} : { breaks: props.breaks }),
      };
      return (sample: IAutoMovieMotionHumanPose.ITrajectory["sample"]) =>
        prepareHumanSampledTrajectory({ ...fixed, sample });
    }
    case "rest": {
      const { support } = query;
      return (context: IAutoMovieMotionHumanActionContext): IAutoMovieResult<
        (posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null
      > => {
        const frame = prepareHumanFrame(context, support)().at(0);
        if (!frame.success) return frame;
        return {
          ...frame,
          value: prepareHumanFloorRestHeight(context.body, frame.value.position.y),
        };
      };
    }
  }
}
