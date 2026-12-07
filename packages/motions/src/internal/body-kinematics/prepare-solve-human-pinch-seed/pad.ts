import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** A pad region of the hand's surfaces. */
export function pad(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  digit: "thumb" | "index",
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    `${digit}Pad${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
  ];
}
