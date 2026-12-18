import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PiecePhase } from "./PiecePhase";

/** A pinched piece is laid on its place and let go, on the entered stance. */
export const PIECE_PLACEMENT: ReturnType<typeof AutoMovieMotionCompiler.human<PiecePhase>> =
  prepareBuiltinMotion<PiecePhase>(() =>
    AutoMovieMotionCompiler.human<PiecePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
      policy: {},
    }),
  );
