import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";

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
    return AutoMovieGeometryNaturalSpline.create(
      knots.map((k: IAutoMovieViewAxis.IAxisKnot1): number => k.station),
      knots.map((k: IAutoMovieViewAxis.IAxisKnot1): number => k.value),
    );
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
      const dx: [number, number] = AutoMovieGeometryNaturalSpline.derivative(
        sx,
        station,
      );
      const dz: [number, number] = AutoMovieGeometryNaturalSpline.derivative(
        sz,
        station,
      );
      return AutoMovieGeometryViewAxisJet.parameter(
        AutoMovieGeometryViewAxisJet.fixed(
          at(station),
          [dx[0], 1, dz[0]],
          [dx[1], 0, dz[1]],
        ),
        parameter,
        station,
      );
    },
  };
}
