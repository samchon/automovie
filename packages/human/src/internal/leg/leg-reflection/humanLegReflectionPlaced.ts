import type {
  IAutoMovieHumanLegAxis,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/**
 * A canonical frame, or its station derivative, on a side: the origin and `u`
 * mirrored, and `v` mirrored and turned over, a linear map either way.
 *
 * @param f The canonical frame.
 * @param sign 1 for the left side, -1 for the right.
 */
export function humanLegReflectionPlaced(
  f: IAutoMovieHumanLegAxis.IFrame,
  sign: 1 | -1,
): IAutoMovieLoftSectionFrame {
  return {
    origin: [f.origin[0], f.origin[1], sign * f.origin[2]],
    u: [f.u[0], f.u[1], sign * f.u[2]],
    v: [sign * f.v[0], sign * f.v[1], f.v[2]],
  };
}
