import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { readNaturalSpline } from "../../curve-interpolation/readNaturalSpline";

/**
 * Level plane at each world height, its origin on a horizontal path.
 *
 * The origin `(x(s), s, z(s))` drifts C2 by natural cubic splines while `u =
 * +X` and `v = +Z`.
 */
export function level(
  x: readonly IAutoMovieViewAxis.IAxisKnot1[],
  z: readonly IAutoMovieViewAxis.IAxisKnot1[],
): IAutoMovieViewAxis.IAxis {
  function spline(
    knots: readonly IAutoMovieViewAxis.IAxisKnot1[],
  ): IAutoMovieNaturalCubicSpline {
    const n: number = knots.length;
    const stations: number[] = new Array<number>(n);
    const values: number[] = new Array<number>(n);
    for (let i: number = 0; i < n; ++i) {
      const knot: IAutoMovieViewAxis.IAxisKnot1 = knots[i]!;
      stations[i] = knot.station;
      values[i] = knot.value;
    }
    return AutoMovieGeometryNaturalSpline.create(stations, values);
  }
  const sx: IAutoMovieNaturalCubicSpline = spline(x);
  const sz: IAutoMovieNaturalCubicSpline = spline(z);
  function at(station: number): IAutoMovieLoftSectionFrame {
    return {
      origin: [
        AutoMovieGeometryNaturalSpline.evaluate(sx, station),
        station,
        AutoMovieGeometryNaturalSpline.evaluate(sz, station),
      ],
      u: [1, 0, 0],
      v: [0, 0, 1],
    };
  }
  return {
    at,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null => {
      const rx: [number, number, number] = readNaturalSpline(sx, station);
      const rz: [number, number, number] = readNaturalSpline(sz, station);
      return AutoMovieGeometryViewAxisJet.parameter(
        AutoMovieGeometryViewAxisJet.fixed(
          {
            origin: [rx[0], station, rz[0]],
            u: [1, 0, 0],
            v: [0, 0, 1],
          },
          [rx[1], 1, rz[1]],
          [rx[2], 0, rz[2]],
        ),
        parameter,
        station,
      );
    },
  };
}
