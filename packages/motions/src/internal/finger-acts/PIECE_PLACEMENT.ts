import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { PiecePhase } from "./PiecePhase";

/** A pinched piece is laid on its place and let go, on the entered stance. */
export const PIECE_PLACEMENT: ReturnType<typeof AutoMovieMotionCompiler.human<PiecePhase>> =
    AutoMovieMotionCompiler.human<PiecePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyPlace", index: 0 }],
      policy: {},
    });
