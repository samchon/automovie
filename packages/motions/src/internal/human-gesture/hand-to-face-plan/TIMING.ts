import type { AutoMovieMotionHumanFace } from "../../../everyday/AutoMovieMotionHumanFace";
import type { ITiming } from "./ITiming";

export const TIMING: Readonly<
  Record<AutoMovieMotionHumanFace.IHandToFace["contact"]["type"], ITiming>
> = {
  touch: { approach: 0.625, hold: 1, back: 0.5 },
  cover: { approach: 0.625, hold: 1.2, back: 0.5 },
  wipe: { approach: 0.625, hold: 0.6, back: 0.5 },
  drink: { approach: 1.15, hold: 1.71, back: 1.77 },
  phone: { approach: 1, hold: 3, back: 1 },
};
