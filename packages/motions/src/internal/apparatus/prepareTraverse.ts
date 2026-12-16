import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The climbing support alone, settled at its decisive instant. A refused climb
 * keeps its displayed prefix without the course's events or uses. The caller
 * binds the traverse cuts.
 */
export const prepareTraverse: ReturnType<typeof AutoMovieMotionCompiler.human<"traverse" | "settle">> =
  prepareBuiltinMotion<"traverse" | "settle">(() =>
    AutoMovieMotionCompiler.human<"traverse" | "settle">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "climb", index: 0 },
      onBaseFailure: { events: "none" },
      parts: [],
      policy: { family: "ropeTraverse", decisive: "settle" },
    }),
  );
