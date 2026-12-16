import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { BoardChopPhase } from "./BoardChopPhase";

/** The knife moves over the board on the entered stance. */
export const BOARD_CHOP: ReturnType<typeof AutoMovieMotionCompiler.human<BoardChopPhase>> =
  prepareBuiltinMotion<BoardChopPhase>(() =>
    AutoMovieMotionCompiler.human<BoardChopPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "cut" },
    }),
  );
