import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The swing support alone, released by an inertialized cut that keeps the grips. */
export const prepareSwing: ReturnType<typeof AutoMovieMotionCompiler.human<"swing">> =
  prepareBuiltinMotion<"swing">(() =>
    AutoMovieMotionCompiler.human<"swing">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "swing", index: 0 },
      parts: [],
      policy: {
        interrupts: {
          any: [
            {
              window: { start: 1, end: 1 },
              kind: "inertialize",
              entry: 0,
              keep: ["grip"],
            },
          ],
        },
      },
    }),
  );
