import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** A held object leaves its carrier along the carrier's own line. */
export const CARRIER_DRAW: ReturnType<
  typeof AutoMovieMotionCompiler.human<"draw", "drawn">
> = prepareBuiltinMotion<"draw", "drawn">(() =>
  AutoMovieMotionCompiler.human<"draw", "drawn">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyMove", index: 0 }],
    policy: { decisive: "drawn" },
  }),
);
