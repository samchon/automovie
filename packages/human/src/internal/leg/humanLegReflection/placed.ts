import type { IAutoMovieHumanLegAxis, IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function placed(
  f: IAutoMovieHumanLegAxis.IFrame,
  sign: 1 | -1,
): IAutoMovieLoftSectionFrame {
  return {
    origin: [f.origin[0], f.origin[1], sign * f.origin[2]],
    u: [f.u[0], f.u[1], sign * f.u[2]],
    v: [sign * f.v[0], sign * f.v[1], f.v[2]],
  };
}
