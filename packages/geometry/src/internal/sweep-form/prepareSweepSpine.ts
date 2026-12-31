import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSweepSpine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { arcSegments } from "../model-form/arcSegments";
import { drawingBudget } from "../model-form/drawingBudget";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { ellipsePoints } from "../model-form/ellipsePoints";
import { cross, distance, normalize, subtract } from "../vectors/vector3";
import type { ISweepSpine } from "./ISweepSpine";
import { chordShares } from "./chordShares";
import { loadSweepSpine } from "./loadSweepSpine";
import { mitreRings } from "./mitreRings";
import { readKnotShare } from "./readKnotShare";

/**
 * Read a sweep's path as a curve through its points or as straight lengths between them.
 *
 * @param fixed Whether every section keeps the axes of the start, so a curve carries none.
 */
export function prepareSweepSpine(
  input: IAutoMovieSweepSpine,
  fixed: boolean = false,
):IAutoMovieResult<ISweepSpine, IAutoMovieGeometryError, null> {
  const points: IAutoMovieVector3[] = [];
  let sources: number[] | undefined;
  for (const [i, point] of input.points.entries()) {
    if ("x" in point) {
      points.push(point);
      sources?.push(i);
      continue;
    }
    try {
      const radii = ellipseAxes(point);
      const count = arcSegments(point, radii);
      drawingBudget(points.length + count + Number(Math.abs(point.to - point.from) !== 360));
      sources ??= points.map((_, index) => index);
      for (const { x, y } of ellipsePoints(point, radii, count)) {
        points.push({ x, y, z: 0 });
        sources.push(i);
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return refuseGeometry("surface", error.message, { path: `$input.spine.points[${i}]`, value: point });
    }
  }
  return transport({ ...input, points }, sources, fixed);
}

function transport(
  spine: Parameters<typeof loadSweepSpine>[0],
  sources: readonly number[] | undefined,
  fixed: boolean,
): IAutoMovieResult<ISweepSpine, IAutoMovieGeometryError, null> {
  if (spine.corners !== "mitred") {
    const loaded = loadSweepSpine(spine, fixed ? "start" : true, sources);
    if (!loaded.success) return loaded;
    const { length, point, frame } = loaded.value;
    return {
      ...loaded,
      value: {
        length: length(),
        // Points that fall together share one place.
        points: chordShares(spine.points).filter((at, k, all) => k === 0 || at > all[k - 1]!),
        round: true,
        point,
        frame,
        next: () => null,
      },
    };
  }
  const firstNormal: IAutoMovieVector3 | undefined = firstSegmentNormal(spine.points);
  if (firstNormal === undefined)
    return refuseGeometry("surface", "sweep spine points all coincide", {
      path: "$input.spine.points",
      value: spine.points,
    });
  const warnings: IAutoMovieGeometryError[] = [];
  // The second axis stands across the path and the stated first one.
  const source = (i: number): number => sources?.[i] ?? i;
  const warn = (at: number, reason: string): void => {
    warnings.push({
      ...missGeometry("surface", reason, {
        path: `$input.spine.points[${source(at)}]`,
        value: spine.points[at],
      }),
      severity: "warning",
    });
  };
  const rings = mitreRings(
    spine.points, [], cross(firstNormal, spine.normal),
    (at) => warn(at, `sweep spine doubles back at point ${source(at)}, where its section stands square`),
    (last, at) => warn(at, `sweep spine points ${source(last)} and ${source(at)} coincide and count once`),
  );
  const length: number = rings.at(-1)!.along;
  const points: number[] = rings.map(({ along }, k) =>
    k + 1 === rings.length ? 1 : along / length,
  );
  /** Write the place at `u` and return the ring whose frame belongs to it. */
  const place = (u: number, out: Float64Array, at: number): number => {
    const [k, share] = readKnotShare(points, u);
    const from: IAutoMovieVector3 = rings[k]!.frame.origin;
    const to: IAutoMovieVector3 = rings[Math.min(k + 1, rings.length - 1)]!.frame.origin;
    out[at] = from.x + (to.x - from.x) * share;
    out[at + 1] = from.y + (to.y - from.y) * share;
    out[at + 2] = from.z + (to.z - from.z) * share;
    // The frame of a ring belongs to the length that ends there.
    return share === 0 ? k : k + 1;
  };
  return { success: true, ...(warnings.length && { warnings }), value: {
    length,
    points,
    round: false,
    point: place,
    frame: (u, out, at): void => {
      const { frame: { x, y, normal } } = rings[place(u, out, at)]!;
      out[at + 3] = x.x;
      out[at + 4] = x.y;
      out[at + 5] = x.z;
      out[at + 6] = y.x;
      out[at + 7] = y.y;
      out[at + 8] = y.z;
      out[at + 9] = normal.x;
      out[at + 10] = normal.y;
      out[at + 11] = normal.z;
    },
    next: (u): IAutoMovieVector3 | null => {
      let low: number = 0;
      let high: number = points.length - 1;
      while (low <= high) {
        const mid: number = (low + high) >> 1;
        const value: number = points[mid]!;
        if (value === u) return mid > 0 ? (rings[mid + 1]?.frame.normal ?? null) : null;
        if (value < u) low = mid + 1;
        else high = mid - 1;
      }
      return null;
    },
  } };
}

function firstSegmentNormal(
  route: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | undefined {
  if (route.length < 2) return undefined;
  const near: number = placeWeldDistance(route);
  const start: IAutoMovieVector3 = route[0]!;
  for (let i: number = 1; i < route.length; ++i) {
    const point: IAutoMovieVector3 = route[i]!;
    if (distance(start, point) > near)
      return normalize(subtract(point, start));
  }
  return undefined;
}
