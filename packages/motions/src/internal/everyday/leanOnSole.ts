import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import type { LeanOnInstant } from "./LeanOnInstant";

/** The sole's entry point and heading on the fixed floor. */
export function leanOnSole(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.ISupportContact<LeanOnInstant> {
  const sole: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    },
  )(0);
  const heading: number = AutoMovieMotionHumanFoot.attitude(
    context.entry.feet[side].rotation,
  ).heading;
  return {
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
}
