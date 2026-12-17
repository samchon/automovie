import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The live gaze at operand zero, then the timing outcome at prepared part zero, over the given support. */
export function compileOverlayLook(
  base: IAutoMovieMotionHumanComposition<"react" | "turn" | "track">["base"],
): ReturnType<typeof AutoMovieMotionCompiler.human<"react" | "turn" | "track">> {
  return prepareBuiltinMotion<"react" | "turn" | "track">(() =>
    AutoMovieMotionCompiler.human<"react" | "turn" | "track">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base,
      parts: [
        { type: "input", operation: "lookAt", index: 0 },
        { type: "prepared", index: 0 },
      ],
      policy: { overlay: true },
    }),
  );
}
