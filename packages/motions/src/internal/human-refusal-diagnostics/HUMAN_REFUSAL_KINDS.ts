import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** Refusal categories in the order exposed to diagnostic consumers. */
export const HUMAN_REFUSAL_KINDS: readonly IAutoMovieMotionHumanRefusal.Kind[] = [
  "parameter",
  "reach",
  "affordance",
  "channel",
  "cut",
  "participant",
  "base",
  "rule",
];
