import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { recoveryCuts } from "./recoveryCuts";

/** Open the empty hand while the other one keeps the palmed coin. */
export const EXPRESSIVE_COIN_VANISH_REVEAL: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "opening" | "emptyHandShown" | "displayEnded"
  >
> = prepareBuiltinMotion<"opening" | "emptyHandShown" | "displayEnded">(() =>
  AutoMovieMotionCompiler.human<"opening" | "emptyHandShown" | "displayEnded">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "custodyCarry", index: 0 },
      { type: "input", operation: "handSequence", index: 1, requires: [1] },
    ],
    policy: {
      family: "coinVanishReveal",
      decisive: "emptyHandShown",
      interrupts: recoveryCuts("displayEnded"),
    },
  }),
);
