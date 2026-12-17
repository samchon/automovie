import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
} from "@automovie/interface";

/**
 * A refused acquisition or an observed missing grip, keyed by the original
 * finding so a rejected pacing trial contributes no entry-state dependency.
 */
export const HUMAN_HOLD_FAILURES = new WeakMap<IAutoMovieMotionError, {
  role: "acquire" | "require";
  prop: string;
  side?: AutoMovieHumanSide;
}>();
