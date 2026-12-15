import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import type { LeanOnInstant } from "./LeanOnInstant";

/** The sole's entry point and heading on the fixed floor. */
export function leanOnSole(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieResult<IAutoMovieMotionHumanBase.ISupportContact<LeanOnInstant>, IAutoMovieMotionError, null> {
  const soleFrame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    },
  )(0);
  if (!soleFrame.success) return soleFrame;
  const sole: IAutoMovieRigidTransform = soleFrame.value;
  const heading: number = AutoMovieMotionHumanFoot.attitude(
    context.entry.feet[side].rotation,
  ).heading;
  const value: IAutoMovieMotionHumanBase.ISupportContact<LeanOnInstant> = {
    effector: { type: "foot", side, point: "sole" },
    target: {
      type: "world",
      transform: {
        position: sole.position,
        rotation: AutoMovieMotionHumanPose.heading({
          yaw: heading,
          pitch: 0,
          roll: 0,
        }),
      },
    },
    start: "start",
    end: "end",
  };
  return { ...soleFrame, value };
}
