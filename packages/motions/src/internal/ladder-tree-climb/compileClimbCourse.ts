import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The climbing support alone. A refused course keeps its realized prefix without the clock's events. */
export const compileClimbCourse: ReturnType<typeof AutoMovieMotionCompiler.human<"climb">> =
  prepareBuiltinMotion<"climb">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"climb">> =>
      AutoMovieMotionCompiler.human<"climb">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "climb", index: 0 },
        onBaseFailure: { events: "none" },
        parts: [],
        policy: {},
      }),
  );
