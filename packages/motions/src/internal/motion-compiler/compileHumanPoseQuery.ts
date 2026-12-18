import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import { TRAJECTORY_STEP } from "../posture-curves/sampling/TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanColliderDistanceBody } from "../collider-distance/prepareHumanColliderDistanceBody";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";

/** Compile only the requested posture reader. Bind fixed inputs before sampling. */
export function compileHumanPoseQuery<K extends keyof Queries>(
  kind: K,
  ...args: Parameters<Queries[K]>
): ReturnType<Queries[K]> {
  const operations: { [P in keyof Queries]: (...inputs: Parameters<Queries[P]>) => ReturnType<Queries[P]> } = queries;
  return operations[kind](...args);
}

const queries = {
  placement: prepareHumanColliderPlacement,
  distance: prepareHumanColliderDistanceBody,
  lower(context: IAutoMovieMotionHumanActionContext, knee?: number): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    return prepareLowerHumanPosture(context.body)(knee);
  },
  carry(posture: IAutoMovieMotionHumanPosture, origin: IAutoMovieRigidTransform): (now: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
    return prepareCarryHumanPosture(origin)(posture);
  },
  trajectory(props: IAutoMovieMotionHumanPose.ITrajectory): (t: number) => number[] {
    return prepareHumanSampledTrajectory({
      start: props.start,
      end: props.end,
      sample: props.sample,
      tolerance: {
        kind: "absolute",
        absolute: props.tolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT,
      },
      step: props.step ?? TRAJECTORY_STEP,
      ...(props.marks === undefined ? {} : { marks: props.marks }),
      ...(props.breaks === undefined ? {} : { breaks: props.breaks }),
    });
  },
  rest(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanPose.IRest, "posture">,
  ): IAutoMovieResult<(posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null> {
    const support: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> =
      prepareHumanFrame(context, props.support)().at(0);
    if (!support.success) return support;
    return {
      ...support,
      value: prepareHumanFloorRestHeight(context.body, support.value.position.y),
    };
  },
};

type Queries = typeof queries;
