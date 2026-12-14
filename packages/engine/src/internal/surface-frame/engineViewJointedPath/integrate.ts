import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
import { GAUSS } from "./GAUSS";
import { PANELS } from "./PANELS";

const smoothstep: (ratio: number) => number = prepareMinimumJerk().share;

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
        AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.rotate(tangent, turn.axis, turned), (w * width) / 2),
      );
    }
  return sum;
}
