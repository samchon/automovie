import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CleaningStrokePhase } from "./CleaningStrokePhase";

/** Move a cleaning tool through its course on the entered support. */
export const CLEANING_STROKE: ReturnType<typeof AutoMovieMotionCompiler.human<CleaningStrokePhase>> =
  prepareBuiltinMotion<CleaningStrokePhase>(() =>
    AutoMovieMotionCompiler.human<CleaningStrokePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyShare", index: 0, over: [0] }],
      policy: {},
    }),
  );
