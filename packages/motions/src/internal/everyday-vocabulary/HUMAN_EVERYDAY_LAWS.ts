import { coverFace } from "../face-gestures/coverFace";
import { wipeTears } from "../gesture-vocabulary/phrases/wipeTears";
import { tipHat } from "../../internal/apparel/tipHat";
import { curtsy } from "../../everyday/internal/curtsy";
import { swipeTouchscreen } from "../../internal/device-touch/swipeTouchscreen";

/*
 * Installable action laws for everyday gestures. Use the keys to extend an
 * authoring chain, and register the same laws when planning its performance.
 *
 * ```ts
 * const Chain = AutoMovieMotionHumanChain.extend(HUMAN_EVERYDAY_LAWS);
 * const composition = Chain.subject("guest").stand().curtsy().node;
 * new AutoMovieMotionHumanPerformance({
 *   seed,
 *   performers,
 *   composition,
 *   laws: Object.values(HUMAN_EVERYDAY_LAWS),
 * });
 * ```
 */
export const HUMAN_EVERYDAY_LAWS = {
  coverFace,
  curtsy,
  swipeTouchscreen,
  tipHat,
  wipeTears,
} as const;
