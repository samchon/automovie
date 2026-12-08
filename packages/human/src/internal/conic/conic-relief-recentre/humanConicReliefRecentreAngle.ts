import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanConicReliefRecentre } from "../../../generation/AutoMovieHumanConicReliefRecentre";

/**
 * The chart angle of a world point about a path's origin at a station, radians.
 */
export function humanConicReliefRecentreAngle(axis: IAutoMovieViewAxis.IAxis, station: number, p: Readonly<AutoMovieVector3Tuple>): number {
  const frame = axis.at(station);
  const d: AutoMovieHumanConicReliefRecentre.V3 = AutoMovieEngineSolidVector.sub(
    p,
    frame.origin,
  );
  return Math.atan2(
    AutoMovieEngineSolidVector.dot(d, frame.v),
    AutoMovieEngineSolidVector.dot(d, frame.u),
  );
}
