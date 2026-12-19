import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { recoveryCuts } from "./recoveryCuts";

/**
 * Spell with one free hand on the entered body and leave once the spelling
 * ends.
 */
export const EXPRESSIVE_FINGERSPELL: Readonly<
  Record<AutoMovieHumanSide, ReturnType<typeof declare>>
> = { left: declare("left"), right: declare("right") };

function declare(
  side: AutoMovieHumanSide,
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  return AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { free: [side] } } },
    parts: [{ type: "input", operation: "handSequence", index: 0 }],
    policy: {
      family: "fingerspell",
      interrupts: recoveryCuts("spellingEnded"),
    },
  });
}
