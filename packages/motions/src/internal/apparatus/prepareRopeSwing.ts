import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The rope flight alone, decided at its release. The caller binds the landing cuts. */
export const prepareRopeSwing: ReturnType<typeof AutoMovieMotionCompiler.human<"swing" | "release", "relax">> =
  prepareBuiltinMotion<"swing" | "release", "relax">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"swing" | "release", "relax">> =>
      AutoMovieMotionCompiler.human<"swing" | "release", "relax">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "flightSwing", index: 0 },
        parts: [],
        policy: { family: "ropeSwing", decisive: "release" },
      }),
  );
