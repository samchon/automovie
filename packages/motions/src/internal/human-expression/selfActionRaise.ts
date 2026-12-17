import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { SELF_ACTION } from "./SELF_ACTION";
import { declareRaisedHand } from "./declareRaisedHand";

/**
 * Sweep both arms up through the level and hold them overhead, then lower them
 * the same way: open hands for a yawn's stretch, or fists outside the shoulders
 * for victory, as winners raise them (Hwang and Matsumoto 2014, Motivation and
 * Emotion). The shares of the arm are provisional.
 */
export function selfActionRaise(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  kind: "stretch" | "victory",
): ReturnType<typeof SELF_ACTION> {
  const arms: IAutoMovieMotionHumanPartReachBoth<
    "lift" | "strokeStart" | "recover" | "lower" | "end"
  > = AutoMovieMotionHumanReach.both({ left: arm("left"), right: arm("right") });
  // A yawn's arms take a quarter of it to rise and again to come down
  // (provisional), each in two equal sweeps through the level.
  const yawn: IAutoMovieMotionHumanPhases.Length = {
    type: "default",
    key: "selfAction.yawn",
  };
  const [rise, held, fall]: readonly [
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionHumanPhases.Length,
    IAutoMovieMotionHumanPhases.Length,
  ] =
    kind === "stretch"
      ? [
          { type: "part", of: yawn, share: 0.125 },
          { type: "part", of: yawn, share: 0.5 },
          { type: "part", of: yawn, share: 0.125 },
        ]
      : [
          {
            type: "part",
            of: { type: "operation", operation: arms, end: "strokeStart" },
            share: 0.5,
          },
          AutoMovieMotionHumanPhases.pause("long"),
          {
            type: "part",
            of: { type: "operation", operation: arms, start: "recover" },
            share: 0.5,
          },
        ];
  return SELF_ACTION(context, {
    timing: {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "prepare", length: rise, event: false },
        { name: "lift", length: rise, event: false },
        { name: "strokeStart", length: held, still: true },
        {
          name: "strokeEnd",
          length: AutoMovieMotionHumanPhases.pause("brief"),
          still: true,
        },
        { name: "recover", length: fall },
        { name: "lower", length: fall, event: false },
      ],
    },
    groups: [[arms]],
  });

  function arm(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartReachArm<
    "lift" | "strokeStart" | "recover" | "lower" | "end"
  >["props"] {
    const surface: "palm" | "fist" = kind === "stretch" ? "palm" : "fist";
    const level: ReturnType<typeof declareRaisedHand> = declareRaisedHand(
      side,
      surface,
      "ahead",
      kind === "stretch"
        ? { x: 0, y: 0, z: 0.9, outside: 0 }
        : { x: 0.64, y: 0, z: 0.64, outside: 0 },
    );
    return {
      side,
      shape: kind === "stretch" ? "flat" : "fist",
      elbow: { type: "preset", preset: "hang" },
      stages: [
        { type: "goal", goal: level, start: "lift" },
        {
          type: "goal",
          goal: declareRaisedHand(side, surface, "up", {
            x: 0,
            y: 0.92,
            z: 0.1,
            outside: kind === "stretch" ? 0 : 0.5,
          }),
          start: "strokeStart",
          end: "recover",
        },
        { type: "goal", goal: level, start: "lower" },
      ],
      back: "end",
    };
  }
}
