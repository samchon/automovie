import type { AutoMovieVector3Tuple, IAutoMovieConstructionOutlineParameter, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineViewAxisJet } from "../../../geometry/AutoMovieEngineViewAxisJet";

export function straight(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const w: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(v, u);
  function at(station: number): IAutoMovieLoftSectionFrame {
    return {
      origin: AutoMovieEngineSolidVector.add(
        origin,
        AutoMovieEngineSolidVector.scale(w, station),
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
      AutoMovieEngineViewAxisJet.parameter(
        AutoMovieEngineViewAxisJet.fixed(at(station), w, [0, 0, 0]),
        parameter,
        station,
      ),
  };
}
