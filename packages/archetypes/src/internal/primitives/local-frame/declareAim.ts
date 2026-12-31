import type { IAutoMoviePartFrameAim } from "@automovie/interface";

/** Name the target whose origin gives a facing direction. */
export function declareAim(
  to: IAutoMoviePartFrameAim["to"],
): IAutoMoviePartFrameAim {
  return { to };
}
