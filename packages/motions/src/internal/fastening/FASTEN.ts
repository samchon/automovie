import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { FastenPhase } from "./FastenPhase";

/** Fasten on the entered base and blend out from the relax. */
export const FASTEN: ReturnType<typeof AutoMovieMotionCompiler.human<FastenPhase>> =
  prepareBuiltinMotion<FastenPhase>(() =>
    AutoMovieMotionCompiler.human<FastenPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "handFasten", index: 0 }],
      policy: {
        family: "fasten",
        interrupts: {
          any: [
            {
              window: { start: "relax", end: 1 },
              kind: "inertialize",
              entry: 0,
            },
          ],
        },
        decisive: "fastened",
      },
    }),
  );
