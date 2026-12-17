import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Hold the entered stance and lean the chest over it, then deflect the ball
 * over both only after an admitted lean. Operands are the lean, then the
 * deflection.
 */
export const CHEST_TRAP: ReturnType<typeof AutoMovieMotionCompiler.human<"prepare" | "trap", "relax">> =
  prepareBuiltinMotion<"prepare" | "trap", "relax">(() =>
    AutoMovieMotionCompiler.human<"prepare" | "trap", "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "trunkLean", index: 0, over: [0] },
        {
          type: "input",
          operation: "custodyStrike",
          index: 1,
          over: [0, 1],
          requires: [1],
        },
      ],
      policy: {
        family: "chestTrap",
        decisive: "trap",
        interrupts: defineHumanCuts({
          rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
        }),
      },
    }),
  );
