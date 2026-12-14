import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteField64,
} from "@automovie/interface";

import { differentiateBernsteinVector } from "../bernstein-polynomials/differentiateBernsteinVector";
import { evaluateBernsteinVector } from "../bernstein-polynomials/evaluateBernsteinVector";
import { prepareBernsteinHermiteGrid } from "../bernstein-polynomials/prepareBernsteinHermiteGrid";
import { restrictBernsteinVector } from "../bernstein-polynomials/restrictBernsteinVector";
import { mix } from "../curve/engineCurveMath64/mix";
import type { ILocalHermiteStencilItem } from "./ILocalHermiteStencilItem";
import { prepareLocalHermiteStencil } from "./prepareLocalHermiteStencil";
import { readLocalHermitePathKnots } from "./readLocalHermitePathKnots";

/**
 * Admit increasing physical stations with corresponding continuous open cubic
 * paths, then read each station interval's Hermite cells or a station jet.
 */
export function prepareLocalHermiteField(
  stations: readonly number[],
  paths: readonly IAutoMovieCubicBezierCurve64[],
  interpolation: "quadratic" | "ruled" = "quadratic",
): IAutoMovieLocalHermiteField64.IPrepared {
  if (interpolation !== "quadratic" && interpolation !== "ruled")
    throw new Error(
      "An explicit supported station interpolation is required",
    );
  const count: number = paths.length;
  if (
    count < 2 ||
    stations.length !== count ||
    stations.some(
      (s: number, i: number): boolean => i > 0 && s <= stations[i - 1]!,
    )
  )
    throw new Error(
      "Increasing physical stations and corresponding paths required",
    );
  const knots: number[][] = paths.map(readLocalHermitePathKnots);
  const h: number[] = stations
    .slice(1)
    .map((s: number, i: number): number => s - stations[i]!);
  const stencils: ILocalHermiteStencilItem[][] = stations.map(
    (_: number, j: number): ILocalHermiteStencilItem[] =>
      prepareLocalHermiteStencil(h, count, j),
  );
  function locate(j: number, u: number): number {
    let lo: number = 0,
      hi: number = knots[j]!.length - 2;
    while (lo < hi) {
      const m: number = Math.floor((lo + hi + 1) / 2);
      if (knots[j]![m]! <= u) lo = m;
      else hi = m - 1;
    }
    return lo;
  }
  function coefficients(
    j: number,
    k: number,
  ): AutoMovieBernsteinPolynomial64 {
    return paths[j]!.spans[k]!.map(
      (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [
        p[0],
        p[1],
        p[2],
      ],
    );
  }
  function combine(
    j: number,
    values: Map<number, AutoMovieBernsteinPolynomial64>,
  ): AutoMovieBernsteinPolynomial64 {
    const out: AutoMovieBernsteinPolynomial64 = Array.from(
      { length: 4 },
      (): AutoMovieVector3Tuple => [0, 0, 0],
    );
    // Form secants before weighting so a common spatial translation cancels first.
    for (const { interval, factor } of stencils[j]!)
      for (let k: number = 0; k < 4; k++)
        for (let axis: number = 0; axis < 3; axis++)
          out[k]![axis]! +=
            factor *
            ((values.get(interval + 1)![k]![axis]! -
              values.get(interval)![k]![axis]!) /
              h[interval]!);
    return out;
  }
  return {
    interval: (index: number): IAutoMovieLocalHermiteField64.ICell[] => {
      if (index < 0 || index >= count - 1)
        throw new Error("Station interval index outside field");
      const support: number[] =
        interpolation === "ruled"
          ? [index, index + 1]
          : [
              ...new Set([
                index,
                index + 1,
                ...[...stencils[index]!, ...stencils[index + 1]!].flatMap(
                  (s: ILocalHermiteStencilItem): number[] => [
                    s.interval,
                    s.interval + 1,
                  ],
                ),
              ]),
            ].sort((a: number, b: number): number => a - b);
      const partition: number[] = [
        ...new Set(support.flatMap((j: number): number[] => knots[j]!)),
      ].sort((a: number, b: number): number => a - b);
      return partition
        .slice(0, -1)
        .map((a: number, k: number): IAutoMovieLocalHermiteField64.ICell => {
          const b: number = partition[k + 1]!,
            values: Map<number, AutoMovieBernsteinPolynomial64> = new Map();
          for (const j of support) {
            const piece: number = locate(j, a),
              start: number = knots[j]![piece]!,
              width: number = knots[j]![piece + 1]! - start;
            values.set(
              j,
              restrictBernsteinVector(
                coefficients(j, piece),
                (a - start) / width,
                (b - start) / width,
              ),
            );
          }
          const first: AutoMovieBernsteinPolynomial64 = values.get(index)!,
            last: AutoMovieBernsteinPolynomial64 = values.get(index + 1)!;
          const grid: AutoMovieBernsteinGrid64 =
            interpolation === "ruled"
              ? [
                  first,
                  first.map(
                    (
                      p: AutoMovieVector3Tuple,
                      c: number,
                    ): AutoMovieVector3Tuple => mix(p, last[c]!, 1 / 3),
                  ),
                  first.map(
                    (
                      p: AutoMovieVector3Tuple,
                      c: number,
                    ): AutoMovieVector3Tuple => mix(p, last[c]!, 2 / 3),
                  ),
                  last,
                ]
              : prepareBernsteinHermiteGrid(
                  first,
                  last,
                  combine(index, values),
                  combine(index + 1, values),
                  h[index]!,
                );
          return { u0: a, u1: b, grid };
        });
    },
    station: (
      index: number,
      u: number,
    ): IAutoMovieLocalHermiteField64.IJet => {
      if (index < 0 || index >= count || u < 0 || u > 1)
        throw new Error("Station jet outside admitted chart");
      function point(j: number): AutoMovieVector3Tuple {
        const k: number = locate(j, u),
          width: number = knots[j]![k + 1]! - knots[j]![k]!;
        return evaluateBernsteinVector(coefficients(j, k), (u - knots[j]![k]!) / width);
      }
      const k: number = locate(index, u),
        width: number = knots[index]![k + 1]! - knots[index]![k]!,
        stationPartial: AutoMovieVector3Tuple = [0, 0, 0];
      if (interpolation === "ruled") {
        const incident: number = Math.min(index, count - 2),
          first: AutoMovieVector3Tuple = point(incident),
          last: AutoMovieVector3Tuple = point(incident + 1);
        for (let axis: number = 0; axis < 3; axis++)
          stationPartial[axis] = (last[axis]! - first[axis]!) / h[incident]!;
        return {
          position: point(index),
          pathPartial: evaluateBernsteinVector(
            differentiateBernsteinVector(coefficients(index, k), 1 / width),
            (u - knots[index]![k]!) / width,
          ),
          stationPartial,
        };
      }
      const evaluated: Map<number, AutoMovieVector3Tuple> = new Map();
      for (const { interval, factor } of stencils[index]!) {
        for (const j of [interval, interval + 1])
          if (!evaluated.has(j)) evaluated.set(j, point(j));
        const a: AutoMovieVector3Tuple = evaluated.get(interval)!,
          b: AutoMovieVector3Tuple = evaluated.get(interval + 1)!;
        for (let axis: number = 0; axis < 3; axis++)
          stationPartial[axis]! +=
            factor * ((b[axis]! - a[axis]!) / h[interval]!);
      }
      return {
        position: point(index),
        pathPartial: evaluateBernsteinVector(
          differentiateBernsteinVector(coefficients(index, k), 1 / width),
          (u - knots[index]![k]!) / width,
        ),
        stationPartial,
      };
    },
  };
}
