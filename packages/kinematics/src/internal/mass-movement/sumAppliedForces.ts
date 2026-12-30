import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IWrench } from "../motion-measuring/IWrench";
import { readVectorCurve } from "./readVectorCurve";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Sum what is applied at one second, with the moment about a centre, all in the world.
 *
 * @param fixed Receives each force whose point of application stays put if the centre shifts.
 */
export function sumAppliedForces(
  applied: readonly AutoMovieKinematicsMassMovement.IApplied[],
  second: number,
  side: AutoMovieCompilerSide,
  centre: Vector,
  fixed?: (force: Vector) => void,
): IWrench {
  let [force, moment]: [Vector, Vector] = [ZERO, ZERO];
  for (const one of applied) {
    const push: Vector = readVectorCurve(one.force, second, side);
    force = V.add(force, push);
    if (one.moment)
      moment = V.add(moment, readVectorCurve(one.moment, second, side));
    if (one.at) {
      fixed?.(push);
      moment = V.add(
        moment,
        V.cross(V.subtract(readVectorCurve(one.at, second, side), centre), push),
      );
    }
  }
  return { force, moment };
}
