import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanConicReliefRecentre } from "../../../generation/body/surface/AutoMovieHumanConicReliefRecentre";

/**
 * The chart angle of a world point about a path's origin at a station, radians.
 */
export function humanConicReliefRecentreAngle(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
  p: Readonly<AutoMovieVector3Tuple>,
): number {
  const frame = axis.at(station);
  const d: AutoMovieHumanConicReliefRecentre.V3 = AutoMovieCoreSolidVector.sub(
    p,
    frame.origin,
  );
  return Math.atan2(
    AutoMovieCoreSolidVector.dot(d, frame.v),
    AutoMovieCoreSolidVector.dot(d, frame.u),
  );
}
