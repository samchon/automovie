import type { AutoMovieVector3Tuple, IAutoMovieLoftSurfaceJet } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

export function normal(
  jet: IAutoMovieLoftSurfaceJet,
): AutoMovieVector3Tuple | null {
  const n: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    jet.t,
    jet.s,
  );
  const l: number = Math.hypot(n[0], n[1], n[2]);
  return l > 1e-12 ? [n[0] / l, n[1] / l, n[2] / l] : null;
}
