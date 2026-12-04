import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

export function curvature(oval: IAutoMovieHumanDeltoidCap.IOval): number {
  return oval.rz / (oval.rx * oval.rx);
}
