import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRuleDominant,
} from "@automovie/interface";
import { AutoMovieMotionHumanReach } from "@automovie/motions";

type Instant = IAutoMovieMotionHumanGesture.Instant;

const DOMINANT_HAND: IAutoMovieMotionHumanSideRuleDominant = {
  type: "dominant",
  limb: "hand",
};

function hushArm(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    shape: "point",
    back: "end",
    stages: [
      {
        type: "goal",
        start: "strokeStart",
        end: "retract",
        touch: true,
        goal: {
          effector: { type: "hand", side, surface: "indexTip" },
          target: { type: "site", site: "mouth" },
          align: "contact",
          track: "live",
        },
      },
    ],
  });
}

/** The held forefinger at the lips in the gallery's quiet gestures. */
export const HUSH: IAutoMovieMotionHumanGesture.IStroke = {
  clock: {
    phases: [
      { name: "prepare", length: 0.4, fixed: true, event: false },
      { name: "strokeStart", length: 0, fixed: true },
      { name: "strokeEnd", length: 1, still: true, fixed: true },
      { name: "retract", length: 0.4, fixed: true },
    ],
  },
  operations: [
    {
      type: "sided",
      by: DOMINANT_HAND,
      left: hushArm("left"),
      right: hushArm("right"),
    },
  ],
};
