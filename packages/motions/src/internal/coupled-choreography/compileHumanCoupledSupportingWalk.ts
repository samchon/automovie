import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The shared walk, both arms reaching their holds, then the partner link from the reached posture, with no exit cuts. */
export const compileHumanCoupledSupportingWalk: ReturnType<typeof AutoMovieMotionCompiler.human<"drape" | "walk">> =
  prepareBuiltinMotion<"drape" | "walk">(() =>
    AutoMovieMotionCompiler.human<"drape" | "walk">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "input", index: 0, operation: "reachBoth" },
        // The material frame starts from the actual arrival wrist and elbow.
        { type: "input", index: 1, operation: "meetingLink", over: [0, 1] },
      ],
      policy: { interrupts: {} },
    }),
  );
