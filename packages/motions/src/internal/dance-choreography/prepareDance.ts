import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";

/**
 * Publish the admitted footwork as the support on the beat clock. A failed
 * beat clock binds its span without events and names no decisive beat.
 */
export const prepareDance: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0, events: "bound" },
        base: { type: "input", operation: "footwork", index: 0 },
        parts: [],
        policy: {
          family: "dance",
          interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
        },
      }),
  );
