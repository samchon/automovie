import type { AutoMovieVector3Tuple, IAutoMovieViewJointedPath } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

import { smoothstep } from "./smoothstep";
import { rotate } from "./rotate";

/** Integrate one admitted turn's tangent over an arclength from its start. */
export function integrate(
  tangent: AutoMovieVector3Tuple,
  turn: IAutoMovieViewJointedPath.ITurn,
  length: number,
): AutoMovieVector3Tuple {
  let sum: AutoMovieVector3Tuple = [0, 0, 0];
  const width: number = length / PANELS;
  for (let p: number = 0; p < PANELS; p++)
    for (const [x, w] of GAUSS) {
      const sigma: number = width * (p + (x + 1) / 2);
      const turned: number = turn.angle * smoothstep(sigma / (2 * turn.half));
      sum = AutoMovieEngineSolidVector.add(
        sum,
        AutoMovieEngineSolidVector.scale(rotate(tangent, turn.axis, turned), (w * width) / 2),
      );
    }
  return sum;
}

/**
 * Original ten-point Gauss-Legendre nodes and weights on [-1,1].
 */
const GAUSS: readonly (readonly [number, number])[] = [
  [-0.9739065285171717, 0.0666713443086881],
  [-0.8650633666889845, 0.1494513491505806],
  [-0.6794095682990244, 0.219086362515982],
  [-0.4333953941292472, 0.2692667193099963],
  [-0.1488743389816312, 0.2955242247147529],
  [0.1488743389816312, 0.2955242247147529],
  [0.4333953941292472, 0.2692667193099963],
  [0.6794095682990244, 0.219086362515982],
  [0.8650633666889845, 0.1494513491505806],
  [0.9739065285171717, 0.0666713443086881],
];

/**
 * Original fixed number of displacement quadrature panels.
 */
const PANELS: number = 8;
