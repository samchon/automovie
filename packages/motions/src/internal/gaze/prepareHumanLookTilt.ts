import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";

/** Choose the seeded roll before preparing the joint track. */
export function prepareHumanLookTilt<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.ITilt<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const roll: number | IAutoMovieMotionHumanVariation.IQuantified =
    typeof props.roll === "number"
      ? props.roll
      : AutoMovieMotionHumanVariation.quantity(context, { range: props.roll });
  // The side bend is about each cervical joint's +Z, negative toward the
  // performer's left (`AutoMovieEngineHumanoidJointAxes`), so a roll to the
  // left is a negative abduction.
  const degrees: number = typeof roll === "number" ? roll : roll.value;
  const added: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(1)(
    props.toward === "right" ? degrees : -degrees,
  );
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.add(
    context,
    { ...props, angles: { neck: added.neck!, head: added.head! } },
  );
  return {
    ...part,
    variations: typeof roll === "number" ? [] : [roll.use],
  };
}
