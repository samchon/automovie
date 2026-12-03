import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCatchObject,
} from "@automovie/interface";

/** Read the receiving hands reserved by the staged catch. */
export function stageCatchHands(
  params: IAutoMovieMotionHumanCatchObject.IStageParams,
): readonly AutoMovieHumanSide[] {
  return params.hands === "one"
    ? [params.hand ?? "right"]
    : ["left", "right"];
}
