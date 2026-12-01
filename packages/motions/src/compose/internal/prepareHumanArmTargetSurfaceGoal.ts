import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { assembleHumanArmTarget } from "./assembleHumanArmTarget";

/*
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
    ...HumanHand.offset(body, side, surface, shape).point,
  };
  const hasContact: boolean = AutoMovieEngineVector3.length(contact) >= 1e-9;
  return (
    target: Pick<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "point" | "rotation" | "bend"
    >,
  ): IAutoMovieHumanLimbGoal =>
    assembleHumanArmTarget(
      placeHumanHandSurface(contact, target.point, target.rotation),
      target.bend,
      hasContact ? { ...contact } : contact,
      hasContact,
    );
}
