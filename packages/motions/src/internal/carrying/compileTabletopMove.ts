import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Both grips share the prop's course over the entered stance. */
export const compileTabletopMove: ReturnType<typeof AutoMovieMotionCompiler.human<"travel", "arrive">> =
  prepareBuiltinMotion<"travel", "arrive">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"travel", "arrive">> =>
      AutoMovieMotionCompiler.human<"travel", "arrive">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", operation: "custodyShare", index: 0, over: [0] },
        ],
        policy: { decisive: "arrive" },
      }),
  );
