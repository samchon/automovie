import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { RECOVERY_CUTS } from "./RECOVERY_CUTS";

/** Move the arms, the neck or the shoulders over the entered support. */
export const SELF_ACTION: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "prepare" | "lift" | "strokeStart" | "strokeEnd" | "recover" | "lower"
  >
> = prepareBuiltinMotion<
  "prepare" | "lift" | "strokeStart" | "strokeEnd" | "recover" | "lower"
>(() =>
  AutoMovieMotionCompiler.human<
    "prepare" | "lift" | "strokeStart" | "strokeEnd" | "recover" | "lower"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      family: "selfAction",
      decisive: "strokeStart",
      overlay: true,
      interrupts: RECOVERY_CUTS,
    },
  }),
);
