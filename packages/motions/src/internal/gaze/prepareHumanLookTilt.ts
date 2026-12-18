import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../partner-contact/prepareHumanHeadShare";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { preparePoseAdd } from "../motion-compiler/composition/preparePoseAdd";
import { settleHumanNumber } from "../seeded-variation/settleHumanNumber";

/** Choose the seeded roll and turn before preparing the joint track. */
export function prepareHumanLookTilt<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.ITilt<Instant>,
): ReturnType<typeof preparePoseAdd> {
  const roll: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
    context,
    "roll",
    props.roll,
  );
  if (!roll.success) return roll;
  const yaw: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
    context,
    "yaw",
    props.yaw ?? 0,
  );
  if (!yaw.success) return withContactWarnings(yaw, roll);
  // The side bend is about each cervical joint's +Z, negative toward the
  // performer's left (`AutoMovieCoreHumanoidJointAxes`), so a roll to the
  // left is a negative abduction. The turn is about +Y, positive to the left.
  const toward: number = props.toward === "right" ? -1 : 1;
  const tilted: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(1)(
    -toward * roll.value.value,
  );
  const turned: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(2)(
    toward * yaw.value.value,
  );
  function both(bone: "neck" | "head"): readonly [number, number, number] {
    return [0, tilted[bone]![1], turned[bone]![2]];
  }
  const part: ReturnType<typeof preparePoseAdd> = preparePoseAdd(
    context,
    { ...props, angles: { neck: both("neck"), head: both("head") } },
  );
  if (!part.success) return withContactWarnings(part, roll, yaw);
  return withContactWarnings({
    ...part,
    value: {
      ...part.value,
      variations: [
        ...(part.value.variations ?? []),
        ...roll.value.uses,
        ...yaw.value.uses,
      ],
    },
  }, roll, yaw);
}
