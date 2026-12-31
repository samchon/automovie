import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { normal } from "./normal";

/** Move an admitted station-0 plane along its normal `v × u`. */
export function fixedAxis(
  sourceOrigin: AutoMovieVector3Tuple,
  sourceU: AutoMovieVector3Tuple,
  sourceV: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const origin: AutoMovieVector3Tuple = [...sourceOrigin];
  const u: AutoMovieVector3Tuple = [...sourceU];
  const v: AutoMovieVector3Tuple = [...sourceV];
  const w: AutoMovieVector3Tuple = normal({ origin, u, v });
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
