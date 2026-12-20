import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewAxisJet,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import type { IHumanF1RootAffine } from "./IHumanF1RootAffine";

/**
 * Keep the existing constant affine candidate path policy and physical2.
 * The caller admits its basis, anchor and positive scales before
 * acquiring the source. Translation is constant along each returned axis.
 * Point/vector arithmetic and parameter conversion retain their original
 * evaluation order; only targets uses compensated addition.
 */
export function prepareHumanF1RootControls(
  basis: IAutoMovieLoftSectionFrame,
  scale: readonly [number, number],
  anchor: AutoMovieVector3Tuple,
): IHumanF1RootAffine {
  /**
   * Existing anchored point map; translation and coordinates use world mm.
   */
  function affine(
    point: AutoMovieVector3Tuple,
    translation: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      point,
      anchor,
    );
    const a: number = (scale[0] - 1) * AutoMovieGeometrySolidVector.dot(q, basis.u);
    const b: number = (scale[1] - 1) * AutoMovieGeometrySolidVector.dot(q, basis.v);
    return point.map(
      (value: number, k: number): number =>
        value + translation[k]! + a * basis.u[k]! + b * basis.v[k]!,
    ) as AutoMovieVector3Tuple;
  }

  /**
   * The same constant linear part differentiates the origin once and twice.
   */
  function linear(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    const a: number = (scale[0] -
      1) *
      AutoMovieGeometrySolidVector.dot(point, basis.u);
    const b: number = (scale[1] -
      1) *
      AutoMovieGeometrySolidVector.dot(point, basis.v);
    return point.map(
      (value: number, k: number): number =>
        value + a * basis.u[k]! + b * basis.v[k]!,
    ) as AutoMovieVector3Tuple;
  }

  /**
   * Preserve original u/v and their derivatives while transforming the path
   * origin.
   */
  function axis(
    prior: IAutoMovieViewAxis.IAxis,
    translation: AutoMovieVector3Tuple,
  ): IAutoMovieViewAxis.IAxis {
    if (
      scale[0] === 1 &&
      scale[1] === 1 &&
      translation.every((value: number): boolean => value === 0)
    )
      return prior;

    /**
     * The actual original frame with only its origin transformed.
     */
    function frame(
      value: IAutoMovieLoftSectionFrame,
    ): IAutoMovieLoftSectionFrame {
      return {
        ...value,
        origin: affine(value.origin, translation),
      };
    }
    return {
      at: (s: number): IAutoMovieLoftSectionFrame => frame(prior.at(s)),
      jet: (
        s: number,
        parameter?: IAutoMovieConstructionOutlineParameter,
      ): IAutoMovieViewAxisJet.IJet | null => {
        const value: IAutoMovieViewAxisJet.IJet | null =
          prior.jet?.(s) ?? null;
        return value === null
          ? null
          : AutoMovieGeometryViewAxisJet.parameter(
              {
                value: frame(value.value),
                first: { ...value.first, origin: linear(value.first.origin) },
                second: {
                  ...value.second,
                  origin: linear(value.second.origin),
                },
              },
              parameter,
              s,
            );
      },
    };
  }
  return { axis };
}
