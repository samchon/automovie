import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../../authoring/AutoMovieMotionHumanCut";

/**
 * A reaction interrupts whatever the body was doing, at any instant, as a
 * reflex.
 */
export const STAGGER_ACTION_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "any", window: "anytime", blend: "reflex" }],
  });
