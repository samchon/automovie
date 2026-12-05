import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { prepareHumanGroundFrame } from "../../floor-contact-audit/prepareHumanGroundFrame";

import type { IAtContext as IHumanSupportFrameAtContext } from "./IAtContext";
import { entered as humanSupportFrameEntered } from "./entered";
import { prepareMovingFrame } from "./prepareMovingFrame";

/**
 * Resolve the bearing frame at a film second without sampling derivatives.
 * Parameter context: The action's context.
 * Returns: A reader of the frame at a film second.
 */
export function preparePlacement(
  context: IHumanSupportFrameAtContext,
): (t: number) => IAutoMovieRigidTransform {
  const support: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameEntered(context);
  if (support.kind === "ground") {
    const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
    return (): IAutoMovieRigidTransform => ({
      position: { ...frame.position },
      rotation: { ...frame.rotation },
    });
  }
  const frameAt: (t: number) => IAutoMovieRigidTransform = prepareMovingFrame(
    context,
    support,
  );
  return (t: number): IAutoMovieRigidTransform => {
    const frame: IAutoMovieRigidTransform = frameAt(t);
    return {
      position: frame.position,
      rotation: AutoMovieEngineQuaternion.normalize(frame.rotation),
    };
  };
}
