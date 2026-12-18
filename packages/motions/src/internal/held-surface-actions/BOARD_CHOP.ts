import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { BoardChopPhase } from "./BoardChopPhase";

/** The knife moves over the board on the entered stance. */
export const BOARD_CHOP: ReturnType<typeof AutoMovieMotionCompiler.human<BoardChopPhase>> =
  prepareBuiltinMotion<BoardChopPhase>(() =>
    AutoMovieMotionCompiler.human<BoardChopPhase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            {
              name: "raise",
              length: { type: "parameter", name: "raiseSeconds" },
              fixed: true,
              event: false,
            },
            {
              name: "raised",
              length: { type: "parameter", name: "cutSeconds" },
              fixed: true,
            },
            {
              name: "cut",
              length: { type: "parameter", name: "liftSeconds" },
              fixed: true,
            },
          ],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyMove", index: 0 }],
      policy: { decisive: "cut", interrupts: HOUSEHOLD_END_CUT },
    }),
  );
