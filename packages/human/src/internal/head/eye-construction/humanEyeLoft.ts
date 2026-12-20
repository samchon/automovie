import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";

/**
 * Build one closed rotational conic loft for an eye globe or orbital pocket.
 *
 * Bilateral mirroring (`side = -1`) reflects `z` across the midsagittal plane
 * and flips the vertical axis sign `-side` together with `upper`/`lower`
 * extents so the mirrored loft retains right-handed outward surface orientation.
 */
export function humanEyeLoft(
  name: string,
  frame: IAutoMovieHumanSegmentFrame,
  origin: AutoMovieVector3Tuple,
  side: 1 | -1,
  shape: readonly IHumanEyeGlobeSection[],
): IAutoMovieViewPart {
  if (shape.length < 2)
    throw new Error("eye loft requires at least two meridian sections");
  const start: number = shape[0]!.station;
  const end: number = shape.at(-1)!.station;
  if (!(end > start))
    throw new Error("eye loft requires strictly positive axial span");
  const rows: number = Math.ceil((end - start) / 0.5);
  const reflect: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (
    p: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => [p[0], p[1], side * p[2]];
  const outline: (
    read: (row: IHumanEyeGlobeSection) => number,
  ) => IAutoMovieViewPart.IOutline = (
    read: (row: IHumanEyeGlobeSection) => number,
  ): IAutoMovieViewPart.IOutline => ({
    knots: shape.map(
      (row: IHumanEyeGlobeSection, i: number): IAutoMovieViewPart.IKnot => ({
        site: `${name}.${i}`,
        station: row.station,
        value: read(row),
      }),
    ),
  });
  const ellipse: number = AutoMovieGeometryViewSection.ELLIPSE;
  return {
    name,
    axis: AutoMovieGeometryViewAxis.straight(
      reflect(origin),
      AutoMovieGeometrySolidVector.scale(reflect(frame.axes[1]), -side),
      reflect(frame.axes[2]),
    ),
    stations: Array.from(
      { length: rows + 1 },
      (_: unknown, i: number): number =>
        i === rows ? end : start + ((end - start) * i) / rows,
    ),
    front: {
      positive: outline((row: IHumanEyeGlobeSection): number =>
        side === 1 ? row.lower : row.upper,
      ),
      negative: outline((row: IHumanEyeGlobeSection): number =>
        side === 1 ? -row.upper : -row.lower,
      ),
    },
    side: {
      positive: outline((row: IHumanEyeGlobeSection): number => row.lateral),
      negative: outline((row: IHumanEyeGlobeSection): number => -row.medial),
    },
    fullness: { kind: "shoulder", shoulder: outline((): number => ellipse) },
    pole: "both",
    order: 32,
    samples: 128,
  };
}
