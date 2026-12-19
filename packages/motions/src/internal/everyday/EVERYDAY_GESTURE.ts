import type { IAutoMovieMotionHumanGesture } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { GESTURE_INTERRUPTS } from "../human-gesture/GESTURE_INTERRUPTS";

/** Gesture over any support or carrier. */
export const EVERYDAY_GESTURE: ReturnType<
  typeof AutoMovieMotionCompiler.human<IAutoMovieMotionHumanGesture.Phase>
> = AutoMovieMotionCompiler.human<IAutoMovieMotionHumanGesture.Phase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { overlay: true, interrupts: GESTURE_INTERRUPTS },
  });
