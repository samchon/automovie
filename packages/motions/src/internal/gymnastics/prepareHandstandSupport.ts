import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HandstandInstant } from "./HandstandInstant";

/** The staged hand and foot support alone, leaving the head free and decided once inverted. */
export const prepareHandstandSupport: ReturnType<typeof AutoMovieMotionCompiler.human<HandstandInstant>> =
  prepareBuiltinMotion<HandstandInstant>(() =>
    AutoMovieMotionCompiler.human<HandstandInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: { family: "gymnastics", yields: ["head"], decisive: "inverted" },
    }),
  );
