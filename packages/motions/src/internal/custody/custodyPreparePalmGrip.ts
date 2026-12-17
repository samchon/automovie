import {
  AutoMovieCoreGeometry,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandFrame } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";

/**
 * Carry a held grip site's entered attitude to new palm orientations.
 */
export function custodyPreparePalmGrip(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  site: string,
  side: AutoMovieHumanSide,
): IAutoMovieResult<(palm: IAutoMovieQuaternion) => IAutoMovieQuaternion, IAutoMovieMotionError, null> {
  const hand: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    side,
    "palm",
  )(context.entry.pose);
  const axes: ReturnType<typeof AutoMovieCoreGeometry.normalizeSurfaceFrame> =
    AutoMovieCoreGeometry.normalizeSurfaceFrame({
      origin: hand.point,
      forward: hand.forward,
      normal: hand.normal,
    });
  const palm: IAutoMovieQuaternion = AutoMovieCoreMath.quaternionFromBasis(
    axes.y,
    axes.normal,
    axes.x,
  );
  const grip: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: prop, site },
  })(0);
  if (!grip.success) return grip;
  const relative: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(palm),
    grip.value.rotation,
  );
  return {
    ...grip,
    value: (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
      AutoMovieCoreQuaternion.multiply(rotation, relative),
  };
}
