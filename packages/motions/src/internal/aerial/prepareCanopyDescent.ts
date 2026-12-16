import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

export const prepareCanopyDescent: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = prepareBuiltinMotion<string>(() =>
  AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [],
    policy: { decisive: "touchdown" },
  }),
);
