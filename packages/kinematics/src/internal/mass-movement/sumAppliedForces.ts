import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IWrench } from "../motion-measuring/IWrench";
import { readVectorCurve } from "./readVectorCurve";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Sum what is applied at one second, with the moment about a centre, all in the world.
 *
 * @param fixed Receives each force whose point of application stays put if the centre shifts.
 */
export function sumAppliedForces(
  applied: readonly AutoMovieKinematicsMassMovement.IApplied[],
  second: number,
  side: AutoMovieCompilerSide,
  centre: IAutoMovieVector3,
  fixed?: (force: IAutoMovieVector3) => void,
): IWrench {
  let [force, moment]: [IAutoMovieVector3, IAutoMovieVector3] = [ZERO, ZERO];
  for (const one of applied) {
    const push: IAutoMovieVector3 = readVectorCurve(one.force, second, side);
    force = AutoMovieGeometryVector3.add(force, push);
    if (one.moment)
      moment = AutoMovieGeometryVector3.add(moment, readVectorCurve(one.moment, second, side));
    if (one.at) {
      fixed?.(push);
      moment = AutoMovieGeometryVector3.add(
        moment,
        AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(readVectorCurve(one.at, second, side), centre), push),
      );
    }
  }
  return { force, moment };
}
