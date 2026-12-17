import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PiecePhase } from "./PiecePhase";

/** Lay the held piece down over the entered support on the measured clock. */
export const preparePlacement: ReturnType<typeof AutoMovieMotionCompiler.human<PiecePhase>> =
  prepareBuiltinMotion<PiecePhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<PiecePhase>> =>
      AutoMovieMotionCompiler.human<PiecePhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
        policy: {},
      }),
  );
