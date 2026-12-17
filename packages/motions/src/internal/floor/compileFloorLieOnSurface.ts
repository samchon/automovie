import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Settle onto the surface on the live clock. A refused fit keeps its prefix and the events through its end. */
export const compileFloorLieOnSurface: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "lieOn", index: 0 },
      parts: [],
      onBaseFailure: { events: "throughEnd" },
      policy: {
        decisive: "settled",
        interrupts: {
          any: [
            {
              window: { start: "settled", end: 1 },
              kind: "inertialize",
              entry: 0,
            },
          ],
        },
      },
    }),
  );
