import {
  AutoMovieGeometryBinary64Operations as Exact,
  AutoMovieGeometryMeshExtract as Extract,
} from "@automovie/geometry";
import type { IAutoMovieGarmentSlice } from "@automovie/interface";

/**
 * Cut the layers of a worn outfit at one height and find where they cross.
 *
 * The contours come from the shared mesh section, which counts a vertex on the plane as
 * above it, so no face lies in the plane. Two contours cross where each has ends on both
 * sides of the other by the exact orientation predicate of Shewchuk (1997). A point on
 * the line counts as left of it, so a contour through a corner of another one crosses it
 * once and not on both of the corner's segments.
 */
export function sliceGarments(
  { height, layers }: IAutoMovieGarmentSlice.IProps,
): IAutoMovieGarmentSlice {
  const cut: IAutoMovieGarmentSlice.ILayer[] = layers.map((surface) =>
    ({ layer: surface.layer, contours: outline(surface, height) }));
  const segments: ISegment[][] = cut.map(({ contours }) =>
    contours.flatMap(split),
  );
  const crossings: IAutoMovieGarmentSlice.ICrossing[] = [];
  for (const [i, inner] of cut.entries())
    for (let j: number = i + 1; j < cut.length; ++j)
      for (const a of segments[i]!) for (const b of segments[j]!) {
        if (
          a.high[0] < b.low[0] ||
          b.high[0] < a.low[0] ||
          a.high[1] < b.low[1] ||
          b.high[1] < a.low[1]
        )
          continue;
        const from: number = side(b, a.from);
        const to: number = side(b, a.to);
        if (from >= 0 === to >= 0) continue;
        if (side(a, b.from) >= 0 === side(a, b.to) >= 0) continue;
        const share: number = from / (from - to);
        crossings.push({
          layers: [inner.layer, cut[j]!.layer],
          x: a.from[0] + share * (a.to[0] - a.from[0]),
          z: a.from[1] + share * (a.to[1] - a.from[1]),
        });
      }
  return { height, layers: cut, crossings };
}

/** Millimetres per metre, for the unit of the mesh sections. */
const MILLI: number = 1000;

type Point = readonly [number, number];

/** One piece of a contour with its bounds. */
interface ISegment {
  readonly from: Point;
  readonly to: Point;
  readonly low: Point;
  readonly high: Point;
}

/** The signed side of a segment's line on which a point lies. */
function side({ from, to }: ISegment, point: Point): number {
  return Exact.orient2d(from[0], from[1], to[0], to[1], point[0], point[1]);
}

function split(
  { points, closed }: IAutoMovieGarmentSlice.IContour,
): ISegment[] {
  const count: number = points.length / 2;
  const at = (i: number): Point => [
    points[2 * (i % count)]!,
    points[2 * (i % count) + 1]!,
  ];
  return Array.from({ length: closed ? count : count - 1 }, (_, i) => {
    const [from, to] = [at(i), at(i + 1)];
    return {
      from,
      to,
      low: [Math.min(from[0], to[0]), Math.min(from[1], to[1])],
      high: [Math.max(from[0], to[0]), Math.max(from[1], to[1])],
    };
  });
}

/** Cut one surface, joined where the copies of its seams lie on each other. */
function outline(
  { positions, indices }: IAutoMovieGarmentSlice.ISurface,
  height: number,
): IAutoMovieGarmentSlice.IContour[] {
  const places: Map<string, number> = new Map();
  const rows: number[] = [];
  for (let i: number = 0; i < positions.length; i += 3) {
    const key: string = `${positions[i]},${positions[i + 1]},${positions[i + 2]}`;
    const row: number = places.get(key) ?? i / 3;
    places.set(key, row);
    rows.push(row);
  }
  const [section] = Extract.outline(
    {
      positions: Float64Array.from(positions, (value) => value * MILLI),
      indices: Array.from(indices, (i) => rows[i]!),
    },
    {
      origin: [0, 0, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    [height * MILLI],
    1,
  );
  // The section's plane has Z first and X second.
  return section!.loops.filter(({ points }) => points.length > 1).map((
    { points, closed },
  ) =>
    ({ closed, points: points.flatMap(([z, x]) => [x / MILLI, z / MILLI]) }));
}
