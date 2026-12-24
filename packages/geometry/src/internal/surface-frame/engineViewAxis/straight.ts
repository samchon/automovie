import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";

/** Straight axis: the station-0 plane moved along its normal `v × u`. */
export function straight(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const w: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(v, u);
  function at(station: number): IAutoMovieLoftSectionFrame {
    return {
      origin: AutoMovieGeometrySolidVector.add(
        origin,
        AutoMovieGeometrySolidVector.scale(w, station),
      ),
      u: [...u],
      v: [...v],
    };
  }
  return {
    at,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null =>
      AutoMovieGeometryViewAxisJet.parameter(
        AutoMovieGeometryViewAxisJet.fixed(at(station), w, [0, 0, 0]),
        parameter,
        station,
      ),
  };
}
