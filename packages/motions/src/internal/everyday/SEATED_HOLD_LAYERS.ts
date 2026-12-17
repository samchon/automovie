import type { IAutoMovieMotionHumanPart } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SeatedHoldPhase } from "./SeatedHoldPhase";

/**
 * Seated holds by requested layer, indexed by turn (1), gaze (2) and tilt (4).
 *
 * The seat is entered on the bound clock before the bound `trunkTurn` operand
 * turns the trunk, and a refused turn aborts the hold. The gaze reads the
 * following `lookAt` operand over the seat and turn, so it fits on the turned
 * trunk, and the tilt reads the last `lookTilt` operand on its own. Each
 * occurrence binds its cuts.
 */
export const SEATED_HOLD_LAYERS: readonly ReturnType<typeof AutoMovieMotionCompiler.human<SeatedHoldPhase>>[] =
  Array.from({ length: 8 }, (
    _: unknown,
    layers: number,
  ): ReturnType<typeof AutoMovieMotionCompiler.human<SeatedHoldPhase>> =>
    prepareBuiltinMotion<SeatedHoldPhase>(() => {
      const turn: boolean = (layers & 1) !== 0;
      const gaze: boolean = (layers & 2) !== 0;
      const parts: IAutoMovieMotionHumanPart<SeatedHoldPhase | "start" | "end">[] = [];
      if (turn)
        parts.push({ type: "input", operation: "trunkTurn", index: 0, abortOnRefusal: true });
      if (gaze)
        parts.push({
          type: "input",
          operation: "lookAt",
          index: turn ? 1 : 0,
          ...(turn ? { over: [0, 1] } : {}),
        });
      if ((layers & 4) !== 0)
        parts.push({ type: "input", operation: "lookTilt", index: (turn ? 1 : 0) + (gaze ? 1 : 0) });
      return AutoMovieMotionCompiler.human<SeatedHoldPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts,
        policy: { decisive: "settled" },
      });
    }),
  );
