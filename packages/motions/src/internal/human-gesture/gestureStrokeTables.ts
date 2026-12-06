import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import { GESTURE_STROKE_HANDS } from "./GESTURE_STROKE_HANDS";
import { GESTURE_STROKE_RHYTHM } from "./GESTURE_STROKE_RHYTHM";
import type { GestureHands } from "./GestureHands";
import type { IGestureStrokeRhythm } from "./IGestureStrokeRhythm";

/**
 * The gesture tables for the executable case reader, which still reads them
 * together; read `GESTURE_STROKE_RHYTHM` and `GESTURE_STROKE_HANDS` instead.
 */
export const gestureStrokeTables: {
  RHYTHM: Readonly<
    Record<IAutoMovieMotionHumanGestureStroke.Kind, IGestureStrokeRhythm>
  >;
  HANDS: Readonly<Record<IAutoMovieMotionHumanGestureStroke.Kind, GestureHands>>;
} = { RHYTHM: GESTURE_STROKE_RHYTHM, HANDS: GESTURE_STROKE_HANDS };
