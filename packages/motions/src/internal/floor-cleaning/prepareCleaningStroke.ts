import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CleaningStrokePhase } from "./CleaningStrokePhase";

/** The tool's shared course over the entered stance. */
export const prepareCleaningStroke: ReturnType<typeof AutoMovieMotionCompiler.human<CleaningStrokePhase>> =
  prepareBuiltinMotion<CleaningStrokePhase>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<CleaningStrokePhase>> =>
      AutoMovieMotionCompiler.human<CleaningStrokePhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", operation: "custodyShare", index: 0, over: [0] },
        ],
        policy: {},
      }),
  );
