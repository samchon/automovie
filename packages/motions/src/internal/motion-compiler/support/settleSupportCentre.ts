import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../../reference-frames/FORWARD";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";
import { settleHumanNumber } from "../../seeded-variation/settleHumanNumber";

/**
 * Settle where a key puts the centre of mass.
 *
 * The centre is held only along the frame's own line, so it stays free across it
 * and in height. A distance stated for each sex leaves the centre of a performer
 * without a sex free.
 */
export function settleSupportCentre(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  { of, behind }: IAutoMovieMotionHumanPose.IFitCentre,
  time: number,
): IAutoMovieResult<
  ISettledSupportCentre | undefined,
  IAutoMovieMotionError,
  null
> {
  const { sex }: typeof context.body = context.body;
  const range: IAutoMovieMotionHumanVariation.IRange | undefined =
    "female" in behind
      ? sex === undefined
        ? undefined
        : behind[sex]
      : behind;
  if (range === undefined) return { success: true, value: undefined };
  const distance: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
    context,
    `${axis}.behind`,
    range,
  );
  if (!distance.success) return distance;
  const frame: ReturnType<
    ReturnType<typeof prepareExternalHumanFrame>["at"]
  > = prepareExternalHumanFrame(context, of).at(time);
  if (!frame.success) return frame;
  const direction: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.value.rotation,
    FORWARD,
  );
  return {
    ...frame,
    value: {
      centre: {
        point: AutoMovieCoreVector3.addScaled(
          frame.value.position,
          direction,
          -distance.value.value,
        ),
        axes: [{ type: "direction", direction }],
      },
      uses: distance.value.uses,
    },
  };
}

/** A centre of mass the fit holds and what its distance was read from. */
interface ISettledSupportCentre {
  /** The centre's place along one line. */
  centre: IAutoMovieMotionHumanFitGoals.ICentre;

  /** What the plan reports. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
