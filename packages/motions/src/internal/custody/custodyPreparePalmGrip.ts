import {
  AutoMovieEngineGeometry,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";

/**
 * Carry a held grip site's entered attitude to new palm orientations.
 */
export function custodyPreparePalmGrip(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  site: string,
  side: AutoMovieHumanSide,
): (palm: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const hand: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body,
    side,
    "palm",
  )(context.entry.pose);
  const axes: ReturnType<typeof AutoMovieEngineGeometry.normalizeSurfaceFrame> =
    AutoMovieEngineGeometry.normalizeSurfaceFrame({
      origin: hand.point,
      forward: hand.forward,
      normal: hand.normal,
    });
  const palm: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
    axes.y,
    axes.normal,
    axes.x,
  );
  const grip: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: prop, site },
  })(0);
  const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(palm),
    grip.rotation,
  );
  return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(rotation, relative);
}
