import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { assembleHumanArmTarget } from "./assembleHumanArmTarget";

/**
 * Prepare a fixed local hand surface while world placement keeps varying.
 */
export function prepareHumanArmTargetSurfaceGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
): (
  target: Pick<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "point" | "rotation" | "bend"
  >,
) => IAutoMovieHumanLimbGoal {
  const contact: IAutoMovieVector3 = {
    ...humanHandPrepareOffset(body, side, surface, shape)().point,
  };
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(contact);
  const hasContact: boolean = AutoMovieEngineVector3.length(contact) >= 1e-9;
  return (
    target: Pick<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "point" | "rotation" | "bend"
    >,
  ): IAutoMovieHumanLimbGoal =>
    assembleHumanArmTarget(
      place(target.point, target.rotation),
      target.bend,
      contact,
      hasContact,
    );
}
