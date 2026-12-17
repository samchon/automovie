import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Tilt the head over any support, cut in or out of smoothly at any time. */
export const EVERYDAY_HEAD_TILT: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "strokeStart" | "stroke" | "strokeEnd",
    "ready" | "relax"
  >
> = prepareBuiltinMotion<
  "strokeStart" | "stroke" | "strokeEnd",
  "ready" | "relax"
>(() =>
  AutoMovieMotionCompiler.human<
    "strokeStart" | "stroke" | "strokeEnd",
    "ready" | "relax"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "lookTilt", index: 0 }],
    policy: {
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
    },
  }),
);
