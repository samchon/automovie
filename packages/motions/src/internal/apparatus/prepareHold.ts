import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The hang alone, decided once supported. Each apparatus supplies its own cuts. */
export const prepareHold: ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "supported" | "held">> =
  prepareBuiltinMotion<"approach" | "supported" | "held">(() =>
    AutoMovieMotionCompiler.human<"approach" | "supported" | "held">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "hang", index: 0 },
      parts: [],
      policy: { decisive: "supported" },
    }),
  );
