import { coverFace } from "../../daily/internal/coverFace";
import { wipeTears } from "../../daily/internal/wipeTears";
import { tipHat } from "../../dressing/internal/tipHat";
import { curtsy } from "./curtsy";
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
