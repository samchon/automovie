import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../geometry/curve/AutoMovieGeometrySplineCurve";
import { AutoMovieGeometryLoftJet } from "../../geometry/loft/AutoMovieGeometryLoftJet";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSurfaceJet } from "../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidBlendChain } from "../../geometry/solid/IAutoMovieSolidBlendChain";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { SOLID_BLEND_CHAIN_LEVEL } from "./SOLID_BLEND_CHAIN_LEVEL";
import { SOLID_BLEND_CHAIN_STILL } from "./SOLID_BLEND_CHAIN_STILL";

export function solidBlendChainStrip(
  name: string,
  columns: IAutoMovieSolidBlendChain.IStripColumns,
  outward: AutoMovieVector3Tuple,
  inner: IAutoMovieSolidBlendChain.IStripInner = [],
): IAutoMovieSolidBlendChain.IStripResult {
  const count: number = columns.length;
  if (count < 8 || count % 4 !== 0) return null;

  // The station span: the mean chord between the rails.
  let chord: number = 0;
  for (const c of columns)
    chord += hypotBinary64(
      c.end.point[0] - c.start.point[0],
      c.end.point[1] - c.start.point[1],
      c.end.point[2] - c.start.point[2],
    );
  const L: number = chord / count;
  if (!(L > 0) || !Number.isFinite(L)) return null;

  /**
   * Build one layer on the shared physical chord clock.
   *
   * Station derivatives scale by L; `rows` holds each column's point and its
   * two cross derivatives.
   */
  function layer(
    y: number,
    rows: readonly (readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ])[],
  ): IAutoMovieLoftChain.ILayer {
    /** Read world X/Z ribbon components in the level storage plane. */
    function plane(k: 0 | 1 | 2, by: number): number[] {
      return AutoMovieGeometrySplineCurve.interpolate(
        rows.map(
          (
            r: readonly [
              AutoMovieVector3Tuple,
              AutoMovieVector3Tuple,
              AutoMovieVector3Tuple,
            ],
          ): [number, number] => [r[k][0] * by, r[k][2] * by],
        ),
      );
    }

    /** Read the world Y lift along the level frame's normal. */
    function height(k: 0 | 1 | 2, by: number): number[] {
      return AutoMovieGeometrySplineCurve.interpolate(
        rows.map(
          (
            r: readonly [
              AutoMovieVector3Tuple,
              AutoMovieVector3Tuple,
              AutoMovieVector3Tuple,
            ],
          ): [number, number] => [r[k][1] * by, 0],
        ),
      ).slice(0, count);
    }
    return {
      y,
      frame: SOLID_BLEND_CHAIN_LEVEL,
      frameSlopes: SOLID_BLEND_CHAIN_STILL,
      frameCurvatures: SOLID_BLEND_CHAIN_STILL,
      coefficients: plane(0, 1),
      slopes: plane(1, 1 / L),
      curvatures: plane(2, 1 / (L * L)),
      lift: height(0, 1),
      liftSlopes: height(1, 1 / L),
      liftCurvatures: height(2, 1 / (L * L)),
    };
  }
  const chain: IAutoMovieLoftChain = {
    name,
    basis: "spline",
    order: count,
    rule: "polar",
    samples: count,
    layers: [
      layer(
        0,
        columns.map(
          (
            c: (typeof columns)[number],
          ): [
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
          ] => [c.start.point, c.start.first, c.start.second],
        ),
      ),
      ...inner.map(
        (section: {
          t: number;
          jets: readonly [
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
          ][];
        }): IAutoMovieLoftChain.ILayer => layer(section.t * L, section.jets),
      ),
      layer(
        L,
        columns.map(
          (
            c: (typeof columns)[number],
          ): [
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
            AutoMovieVector3Tuple,
          ] => [c.end.point, c.end.first, c.end.second],
        ),
      ),
    ],
  };

  // A blend is an annulus, not a tube about its storage frame's origin.
  // Its rail continues the start surface's oriented surface. A regular
  // connected strip keeps that sign; one anchor is not a global
  // certificate for the periodic interpolation between columns.
  const sampled = AutoMovieGeometryLoftJet.at(chain, 0, 0);
  if (!sampled.success) return null;
  const edge: IAutoMovieLoftSurfaceJet = sampled.value;
  const facing: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.cross(edge.s, edge.t),
    outward,
  );
  if (!Number.isFinite(facing) || Math.abs(facing) <= 0) return null;
  chain.orientation = facing > 0 ? 1 : -1;
  return { chain, length: L };
}
