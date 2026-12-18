import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Hold something that moves on its own, over the walk the performer is in. */
export const CARRIED_HANDS: ReturnType<
  typeof AutoMovieMotionCompiler.human<string, string>
> = prepareBuiltinMotion<string, string>(() =>
  AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: { overlay: true },
  }),
);
