import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot, length, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";

/** Whether each quad of the points lies on a supporting plane of their hull. */
export function flatSided(
  form: IModelForm,
  points: readonly IAutoMovieVector3[],
  quads: readonly (readonly number[])[],
): boolean {
  const tolerance: number = form.cell!.hull.tolerance;
  for (const quad of quads) {
    const a: IAutoMovieVector3 = points[quad[0]!]!;
    const normal: IAutoMovieVector3 = cross(
      subtract(points[quad[1]!]!, a),
      subtract(points[quad[2]!]!, a),
    );
    const within: number = length(normal) * tolerance;
    const distances: number[] = points.map((p: IAutoMovieVector3): number =>
      dot(normal, subtract(p, a)),
    );
    if (!within || Math.abs(distances[quad[3]!]!) > within ||
      (Math.min(...distances) < -within &&
        Math.max(...distances) > within)) return false;
  }
  return true;
}
