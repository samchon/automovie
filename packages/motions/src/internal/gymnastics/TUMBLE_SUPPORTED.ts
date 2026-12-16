import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * A tumbling skill's support alone, eventless, cut toward standing or walking
 * from the relax; family and decisive instant are bound per occurrence.
 */
export const TUMBLE_SUPPORTED: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0, events: "omit" },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {
        interrupts: defineHumanCuts({
          rows: [
            { target: "stand", window: "fromRelax", blend: "smooth" },
            { target: "walk", window: "fromRelax", blend: "smooth" },
          ],
        }),
      },
    }),
  );
