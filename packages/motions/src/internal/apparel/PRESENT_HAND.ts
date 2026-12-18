import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PresentHandPhase } from "./present-hand/PresentHandPhase";

/** Hold a hand out over the entered support and take it back. */
export const PRESENT_HAND: ReturnType<
  typeof AutoMovieMotionCompiler.human<PresentHandPhase>
> = prepareBuiltinMotion<PresentHandPhase>(() =>
  AutoMovieMotionCompiler.human<PresentHandPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachArm", index: 0 }],
    policy: { family: "presentHand", interrupts: {}, decisive: "ready" },
  }),
);
