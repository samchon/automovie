import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { PresentHandPhase } from "./PresentHandPhase";

/** Raise the presenting arm over the entered support on the measured clock. */
export const preparePresentHandReach: ReturnType<typeof AutoMovieMotionCompiler.human<PresentHandPhase>> =
  prepareBuiltinMotion<PresentHandPhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<PresentHandPhase>> =>
      AutoMovieMotionCompiler.human<PresentHandPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "reachArm", index: 0 }],
        policy: { family: "presentHand", interrupts: {}, decisive: "ready" },
      }),
  );
