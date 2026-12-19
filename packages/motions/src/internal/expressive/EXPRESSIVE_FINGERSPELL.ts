import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { recoveryCuts } from "./recoveryCuts";

/** Spell with one hand on the entered body and leave once the spelling ends. */
export const EXPRESSIVE_FINGERSPELL: ReturnType<
  typeof AutoMovieMotionCompiler.human<string>
> = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "handSequence", index: 0 }],
    policy: {
      family: "fingerspell",
      interrupts: recoveryCuts("spellingEnded"),
    },
  });
