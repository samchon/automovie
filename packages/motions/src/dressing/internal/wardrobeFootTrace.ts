import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { wardrobeFootPassage } from "./wardrobeFootPassage";

/** Observe a footwear preparation on its existing candidate path. */
export const WARDROBE_FOOT_TRACE: unique symbol = Symbol("wardrobeFootTrace");

export interface IWardrobeFootTrace {
  [WARDROBE_FOOT_TRACE]?: (event: IWardrobeFootTraceEvent) => void;
}

export interface IWardrobeFootTraceEvent {
  presentation: wardrobeFootPassage.IPresentation;
  stage: "footing" | "grip" | "trajectory" | "admitted" | "refused";
  refusal?: Pick<AutoMovieMotionHumanRefusal, "kind" | "axis" | "value" | "reason">;
}
