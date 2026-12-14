import {
  AutoMovieCoreMotionSecondary,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanFollow } from "./IHumanFollow";
import { prepareReadHumanChainTip } from "./prepareReadHumanChainTip";

/**
 * A driven chain, its joints in the driver's frame as the window opens, its
 * driver read at knots as close as a body's motion resolves.
 */
export function prepareHumanFollowChain(
  body: IAutoMovieMotionHumanBody,
  props: IHumanFollow,
  observeAnchor: AutoMovieCoreMotionSecondary.IObservedProps<IAutoMovieMotionError>["observeAnchor"],
  opening: IAutoMovieSkeletonPoseResolution.IReading,
  opened: IAutoMovieRigidTransform,
  links: readonly IAutoMovieRigidTransform[],
): AutoMovieCoreMotionSecondary.IObservedResult<IAutoMovieMotionError> {
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalPoint(opened);
  return AutoMovieCoreMotionSecondary.prepareObserved({
    root: local(links[0]!.position),
    joints: props.chain.map(
      (
        bone: AutoMovieHumanoidBone,
        i: number,
      ): IAutoMovieSecondaryChain.IJoint => ({
        tip: local(
          i + 1 < links.length
            ? links[i + 1]!.position
            : prepareReadHumanChainTip(body, bone)(opening),
        ),
        frequency: props.frequency,
        damping: props.damping,
        gravity: 0,
        radius: 0,
      }),
    ),
    observeAnchor,
    start: props.window.start,
    end: props.window.end,
    step: HUMAN_KEY_FINEST,
  });
}
