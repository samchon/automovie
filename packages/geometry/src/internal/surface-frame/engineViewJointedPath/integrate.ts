import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
import { rotate } from "../../vectors/tuple3/rotate";
import { GAUSS } from "./GAUSS";
import { PANELS } from "./PANELS";

const smoothstep: (ratio: number) => number = prepareMinimumJerk().share;

// Panel coordinates are fixed. Preserve the original node order and the
// multiplication before halving each weight, including for subnormal widths.
const nodes: Float64Array = new Float64Array(2 * PANELS * GAUSS.length);
for (let p: number = 0; p < PANELS; ++p)
  for (let i: number = 0; i < GAUSS.length; ++i) {
    const offset: number = 2 * (p * GAUSS.length + i);
    nodes[offset] = p + (GAUSS[i]![0] + 1) / 2;
    nodes[offset + 1] = GAUSS[i]![1];
  }

/** Integrate one admitted turn's tangent over an arclength from its start. */
export function integrate(
  tangent: AutoMovieVector3Tuple,
  turn: IAutoMovieViewJointedPath.ITurn,
  length: number,
): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = [0, 0, 0];
  const { axis, angle, half }: IAutoMovieViewJointedPath.ITurn = turn;
  const perpendicular: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    axis,
    tangent,
  );
  const projection: number = AutoMovieGeometrySolidVector.dot(axis, tangent);
  const span: number = 2 * half;
  const width: number = length / PANELS;
  const direction: AutoMovieVector3Tuple = [0, 0, 0];
  for (let i: number = 0; i < nodes.length; i += 2) {
    const sigma: number = width * nodes[i]!;
    const turned: number = angle * smoothstep(sigma / span);
    rotate(tangent, axis, turned, perpendicular, projection, direction);
    const weight: number = (nodes[i + 1]! * width) / 2;
    sum[0] += direction[0] * weight;
    sum[1] += direction[1] * weight;
    sum[2] += direction[2] * weight;
  }
  return sum;
}
