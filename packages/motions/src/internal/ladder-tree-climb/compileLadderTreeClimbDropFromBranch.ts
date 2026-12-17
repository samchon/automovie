import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The prepared flight from the branch on its own clock, decided at release. */
export const compileLadderTreeClimbDropFromBranch: ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "drop">> =
  prepareBuiltinMotion<"hold" | "drop">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<"hold" | "drop">> =>
      AutoMovieMotionCompiler.human<"hold" | "drop">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "fly", index: 0 },
        parts: [],
        policy: { decisive: "release" },
      }),
  );
