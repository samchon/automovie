import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

export function handSite(
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface = "palm",
) {
  return `${surface === "wrist" ? "palm" : surface}${side === "left" ? "Left" : "Right"}` as const;
}
