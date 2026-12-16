import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { handToFace } from "../held-prop/handToFace";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Publish an already placed hand-to-face task on its eventless summary clock.
 * Each occurrence binds the realized end, the placed base, its decisive
 * arrival and, when the task names one, its family. Only a complete task
 * interrupts and names its arrival.
 */
export const prepareFaceSummary: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: { interrupts: handToFace.interrupts, overlay: handToFace.overlay },
    }),
  );
