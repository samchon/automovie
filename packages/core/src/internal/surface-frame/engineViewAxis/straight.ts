import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";
import { AutoMovieCoreViewAxisJet } from "../../../geometry/surface/AutoMovieCoreViewAxisJet";

/** Straight axis: the station-0 plane moved along its normal `v × u`. */
export function straight(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const w: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(v, u);
  function at(station: number): IAutoMovieLoftSectionFrame {
    return {
      origin: AutoMovieCoreSolidVector.add(
        origin,
        AutoMovieCoreSolidVector.scale(w, station),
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
      AutoMovieCoreViewAxisJet.parameter(
        AutoMovieCoreViewAxisJet.fixed(at(station), w, [0, 0, 0]),
        parameter,
        station,
      ),
  };
}
