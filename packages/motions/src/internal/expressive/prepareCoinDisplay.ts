import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Keep the coin in its admitted grip, then show the displaying hand once the
 * custody succeeds. The hand reads the original entry, independently of the
 * grip.
 */
export const prepareCoinDisplay: ReturnType<
  typeof AutoMovieMotionCompiler.human<"opening" | "emptyHandShown" | "displayEnded">
> = prepareBuiltinMotion<"opening" | "emptyHandShown" | "displayEnded">(() =>
  AutoMovieMotionCompiler.human<"opening" | "emptyHandShown" | "displayEnded">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "custodyCarry", index: 0, at: "beforeBase" },
      { type: "input", operation: "handSequence", index: 1, requires: [1] },
    ],
    policy: { family: "coinVanishReveal", decisive: "emptyHandShown" },
  }),
);
