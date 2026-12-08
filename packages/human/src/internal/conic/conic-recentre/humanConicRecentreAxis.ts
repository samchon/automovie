import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineViewAxisJet,
} from "@automovie/engine";
import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * The base path with its origin moved along the origin line, every section plane and chart direction kept: at a station the origin
 * is `o + cu u + cv v`, `cu` and `cv` the natural cubics through the line's knot shifts. Where the base gives its jet, the moved
 * path gives its own by the product rule.
 *
 * @evidence contracts/development/implementation.md#principled-implementation `o' = o + cu u + cv v`, so `o'_1 = o_1 + cu_1 u + cu u_1 + cv_1 v + cv v_1` and `o'_2 = o_2 + cu_2 u + 2 cu_1 u_1 + cu u_2 + cv_2 v + 2 cv_1 v_1 + cv v_2`; `u`, `v` and their derivatives are the base's.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One wrapper over the base's `at` and `jet`.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A base without a jet yields none; a selected coordinate is converted by the engine's own jet conversion from the station jet.
 * @evidence contracts/development/implementation.md#efficient-algorithms One base read and two spline reads per query.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Both callbacks share the two prepared splines.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The axis retains the base and two knot-sized splines.
 */
export function humanConicRecentreAxis(
  base: IAutoMovieViewAxis.IAxis,
  knots: readonly number[],
  line: IAutoMovieHumanConicRecentre.ILine,
): IAutoMovieViewAxis.IAxis {
  const [cu, cv] = [
    AutoMovieEngineNaturalSpline.create(knots, line.u),
    AutoMovieEngineNaturalSpline.create(knots, line.v),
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
        [AutoMovieEngineNaturalSpline.evaluate(cu, station), frame.u],
        [AutoMovieEngineNaturalSpline.evaluate(cv, station), frame.v],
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
        AutoMovieEngineNaturalSpline.evaluate(cu, station),
        AutoMovieEngineNaturalSpline.evaluate(cv, station),
      ];
      const [[u1, u2], [v1, v2]] = [
        AutoMovieEngineNaturalSpline.derivative(cu, station),
        AutoMovieEngineNaturalSpline.derivative(cv, station),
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
      return AutoMovieEngineViewAxisJet.parameter(moved, parameter, station);
    },
  };
}
