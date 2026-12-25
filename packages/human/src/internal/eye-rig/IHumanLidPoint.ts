import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One material sample of the aperture and its surrounding skin. */
export interface IHumanLidPoint {
  /** Rest position in eye-centred head axes, metres. */
  rest: AutoMovieVector3Tuple;

  /** Rest radial clearance in metres. */
  gap: number;

  /** Turn about the middle of the eye from rest to a symmetric blink, axis times radians. */
  turn: AutoMovieVector3Tuple;

  /** Change in radial clearance to a symmetric blink, metres. */
  lift: number;
}
