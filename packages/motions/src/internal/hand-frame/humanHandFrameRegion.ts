import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** Read the body's declared geometry for a hand region. */
function region(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
): IAutoMovieHumanoidSurfaces.IFrame {
  const key =
    `${surface}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
  const frame: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    body.surfaces.regions[key];
  if (frame === undefined)
    throw new TypeError(
      `Cannot prepare ${side} ${surface}: missing region ${key}`,
    );
  return frame;
}

export { region as humanHandFrameRegion };
