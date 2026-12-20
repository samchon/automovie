import {
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryViewAxisJet,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * The base path with its origin moved along the origin line, every section plane and chart direction kept: at a station the origin
 * is `o + cu u + cv v`, `cu` and `cv` the natural cubics through the line's knot shifts. Where the base gives its jet, the moved
 * path gives its own by the product rule.
 */
export function humanConicRecentreAxis(
  base: IAutoMovieViewAxis.IAxis,
  knots: readonly number[],
  line: IAutoMovieHumanConicRecentre.ILine,
): IAutoMovieViewAxis.IAxis {
  const [cu, cv] = [
    AutoMovieGeometryNaturalSpline.create(knots, line.u),
    AutoMovieGeometryNaturalSpline.create(knots, line.v),
  ];
  type V = [number, number, number];
  function mix(terms: readonly (readonly [number, readonly number[]])[]): V {
    return [0, 1, 2].map((c: number): number =>
      terms.reduce(
        (
          sum: number,
          [k, vector]: readonly [number, readonly number[]],
        ): number => sum + k * vector[c]!,
        0,
      ),
    ) as V;
  }
  function at(station: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> {
    const frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]> =
      base.at(station);
    return {
      ...frame,
      origin: mix([
        [1, frame.origin],
        [AutoMovieGeometryNaturalSpline.evaluate(cu, station), frame.u],
        [AutoMovieGeometryNaturalSpline.evaluate(cv, station), frame.v],
      ]),
    };
  }
  if (base.jet === undefined) return { at };
  return {
    at,
    jet: (
      station: number,
      parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
    ): IAutoMovieViewAxisJet.IJet | null => {
      const j: IAutoMovieViewAxisJet.IJet | null = base.jet!(station);
      if (j === null) return null;
      const [u0, v0] = [
        AutoMovieGeometryNaturalSpline.evaluate(cu, station),
        AutoMovieGeometryNaturalSpline.evaluate(cv, station),
      ];
      const [[u1, u2], [v1, v2]] = [
        AutoMovieGeometryNaturalSpline.derivative(cu, station),
        AutoMovieGeometryNaturalSpline.derivative(cv, station),
      ];
      const moved: IAutoMovieViewAxisJet.IJet = {
        value: {
          ...j.value,
          origin: mix([
            [1, j.value.origin],
            [u0, j.value.u],
            [v0, j.value.v],
          ]),
        },
        first: {
          ...j.first,
          origin: mix([
            [1, j.first.origin],
            [u1, j.value.u],
            [u0, j.first.u],
            [v1, j.value.v],
            [v0, j.first.v],
          ]),
        },
        second: {
          ...j.second,
          origin: mix([
            [1, j.second.origin],
            [u2, j.value.u],
            [2 * u1, j.first.u],
            [u0, j.second.u],
            [v2, j.value.v],
            [2 * v1, j.first.v],
            [v0, j.second.v],
          ]),
        },
      };
      return AutoMovieGeometryViewAxisJet.parameter(moved, parameter, station);
    },
  };
}
