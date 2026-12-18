import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartLookTilt,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import type { ContactResponsePhase } from "./ContactResponsePhase";
import { GIVE } from "./give/GIVE";
import { HOLD } from "./give/HOLD";
import { LEAN } from "./give/LEAN";
import { RETURN } from "./give/RETURN";
import { RISE } from "./give/RISE";
import { SHIFT } from "./give/SHIFT";
import { TILT } from "./give/TILT";
import { TURN } from "./give/TURN";

/** Turn the head, or lean and shift the trunk, away from a contact or toward it. */
export function give(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
): ReturnType<typeof GIVE> {
  const {
    part = "head",
    way = "away",
    intensity = 1,
  }: IAutoMovieMotionHumanGive.IParams = context.params;
  const away: boolean = way === "away";
  const target: IAutoMovieMotionFrameTarget | undefined =
    context.params.target === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.of({ target: context.params.target });
  const window: {
    start: "start";
    end: "end";
    rise: { start: "start"; end: ContactResponsePhase };
    fall: { start: ContactResponsePhase; end: "end" };
  } = {
    start: "start",
    end: "end",
    rise: { start: "start", end: "stroke" },
    fall: { start: "relax", end: "end" },
  };
  const turn = (
    toward: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartLookTilt<ContactResponsePhase | "start" | "end"> => ({
    type: "lookTilt",
    props: {
      ...window,
      roll: { type: "range", range: TILT, share: intensity },
      yaw: { type: "range", range: TURN, share: intensity },
      toward,
    },
  });
  const operation: IAutoMovieMotionHumanOperand<
    ContactResponsePhase | "start" | "end"
  > =
    part === "trunk"
      ? {
          type: "trunkLean",
          props: {
            ...window,
            toward:
              target === undefined
                ? { type: "heading", azimuth: away ? 180 : 0 }
                : { type: "target", target, away },
            angle: { type: "range", range: LEAN, share: intensity },
            share: "hips",
            shift: { shares: { stature: intensity }, factor: SHIFT },
          },
        }
      : target === undefined
        ? turn("left")
        : {
            type: "sided",
            by: { type: "toward", target, ...(away ? { other: true } : {}) },
            left: turn("left"),
            right: turn("right"),
          };
  return GIVE(context, {
    timing: {
      phases: [
        { name: "strokeStart", length: { type: "range", range: RISE } },
        { name: "stroke", length: { type: "range", range: HOLD }, still: true },
        { name: "relax", length: { type: "range", range: RETURN } },
      ],
    },
    groups: [[operation]],
  });
}
