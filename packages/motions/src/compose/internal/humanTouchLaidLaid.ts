import { humanTouchArmReference } from "./humanTouchArmReference";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchLaidRest } from "./humanTouchLaidRest";

/*
 * The arm of a touch laid on its region, solved once on the entry posture
 * with the elbow's hint: the reference every second's fit of the touch is
 * held to (`ITouch.reference`), its forearm twist kept `MARGIN` degrees
 * inside the forearm's range.
 * Parameter body: The body.
 * Parameter posture: The entry posture.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter place: The region at the entry.
 * Parameter tangent: Which tangent.
 * Parameter hint: The elbow's hint (`bend`), world.
 * Parameter along: What the effector's along axis lies on; the tangent when
 * absent.
 * Parameter facing: What the effector faces, when the lay needs it.
 * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
 * natural when absent.
 * Parameter from: With `reach`, the elbow's place, world.
 * Parameter lean: With `upright`, how far the vessel leans toward the region,
 * degrees (`lie`); upright when absent.
 * Returns: The reference.
 */
export function humanTouchLaidLaid(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  hint: IAutoMovieVector3,
  along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
  facing?: IAutoMovieVector3,
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
  from?: IAutoMovieVector3,
  lean?: number,
): NonNullable<IAutoMovieHumanLimbGoal["reference"]> {
  return humanTouchArmReference(
    body,
    posture,
    side,
    humanTouchLaidRest(
      body,
      posture,
      side,
      effector,
      place,
      tangent,
      hint,
      along,
      facing,
      elbow,
      from,
      lean,
    ),
  );
}
