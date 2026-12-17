import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Solve the partner holds on the walking carrier before approaching them. */
export const compileHumanCoupledSupportingWalk: ReturnType<typeof AutoMovieMotionCompiler.human<"drape" | "walk">> =
  prepareBuiltinMotion<"drape" | "walk">(() =>
    AutoMovieMotionCompiler.human<"drape" | "walk">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "input", index: 0, operation: "meetingLink", over: [0] },
      ],
      policy: { interrupts: {} },
    }),
  );
