import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";

/** A held tool's joint is squeezed, held and returned in the same grip. */
export const HELD_TOOL_WORK: ReturnType<typeof AutoMovieMotionCompiler.human<HeldToolWorkPhase>> =
  prepareBuiltinMotion<HeldToolWorkPhase>(() =>
    AutoMovieMotionCompiler.human<HeldToolWorkPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "inputs", index: 0 },
        { type: "input", operation: "handDriveHeld", index: 0 },
      ],
      policy: {
        family: "workHeld",
        decisive: "actuated",
        interrupts: defineHumanCuts({
          rows: [
            { target: "workHeld", window: { start: 1, end: 1 }, keep: ["grip"] },
          ],
        }),
      },
    }),
  );
