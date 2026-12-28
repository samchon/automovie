import type {
  IAutoMovieMeasureFeatureEdges,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IMeasureFeatureEdgesSide } from "./IMeasureFeatureEdgesSide";
import type { IMeasureFeatureEdgesSidesEntry } from "./IMeasureFeatureEdgesSidesEntry";
import { prepareNearEdges } from "./prepareNearEdges";
import { prepareSegmentTriangleDistance } from "./prepareSegmentTriangleDistance";

const prepareClosestSegment = AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment;
const preparePointSegmentLength = AutoMovieGeometrySegmentGeometryOperations.preparePointSegmentLength;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function measureFeatureEdges(
  props: IAutoMovieMeasureFeatureEdges.IProps,
): IAutoMovieMeasureFeatureEdges.IResult {
  const { positions, indices, reach, angle }: IAutoMovieMeasureFeatureEdges.IProps =
    props;
  if (reach <= 0) throw new Error("feature edge reach must be above zero");
  if (angle <= 0 || angle >= 180)
    throw new Error("feature edge angle must lie between 0 and 180 degrees");
  const flat: number = AutoMovieGeometryMath.cos((angle * Math.PI) / 180);
  if (positions.length % 3 !== 0 || indices.length % 3 !== 0)
    throw new Error(
      "Feature edge positions and indices must be complete triples.",
    );
  const vertexCount: number = positions.length / 3;
  const triangleCount: number = indices.length / 3;

  // 1. Weld exactly equal positions.
  const welded: number[] = new Array<number>(vertexCount);
  const ids: Map<string, number> = new Map();
  for (let v: number = 0; v < vertexCount; ++v) {
    const x: number = positions[3 * v]!,
      y: number = positions[3 * v + 1]!,
      z: number = positions[3 * v + 2]!;
    const key: string = `${x},${y},${z}`;
    let id: number | undefined = ids.get(key);
    if (id === undefined) {
      id = v;
      ids.set(key, id);
    }
    welded[v] = id;
  }
  function point(v: number): IAutoMovieVector3 {
    return {
      x: positions[3 * v]!,
      y: positions[3 * v + 1]!,
      z: positions[3 * v + 2]!,
    };
  }
  const corners: IAutoMovieVector3[][] = [];
  const normals: (IAutoMovieVector3 | null)[] = [];
  for (let t: number = 0; t < triangleCount; ++t) {
    const vs: number[] = [
      indices[3 * t]!,
      indices[3 * t + 1]!,
      indices[3 * t + 2]!,
    ];
    if (vs.some((v: number): boolean => v < 0 || v >= vertexCount))
      throw new Error(`feature edge triangle ${t} has an index out of range`);
    const [a, b, c]: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
      vs.map(point) as [
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
      ];
    corners.push([a, b, c]);
    const n: IAutoMovieVector3 = cross(subtract(b, a), subtract(c, a));
    const length: number = hypotBinary64(n.x, n.y, n.z);
    normals.push(length > 0 ? scale(n, 1 / length) : null);
  }

  // 2. Edges by welded endpoint pair, with the triangles sharing them.
  const sides: Map<string, IMeasureFeatureEdgesSidesEntry> = new Map();
  for (let t: number = 0; t < triangleCount; ++t) {
    if (normals[t] === null) continue;
    for (let k: number = 0; k < 3; ++k) {
      const u: number = indices[3 * t + k]!;
      const v: number = indices[3 * t + ((k + 1) % 3)]!;
      const wu: number = welded[u]!;
      const wv: number = welded[v]!;
      if (wu === wv) continue;
      const key: string = wu < wv ? `${wu}:${wv}` : `${wv}:${wu}`;
      const side: IMeasureFeatureEdgesSide | undefined = sides.get(key);
      if (side === undefined) sides.set(key, { a: u, b: v, triangles: [t] });
      else side.triangles.push(t);
    }
  }
  const edges: IAutoMovieMeasureFeatureEdges.IEdge[] = [];
  for (const side of sides.values()) {
    if (side.triangles.length !== 2) continue;
    const [first, second]: [number, number] = side.triangles as [
      number,
      number,
    ];
    const n1: IAutoMovieVector3 = normals[first]!;
    const n2: IAutoMovieVector3 = normals[second]!;
    if (dot(n1, n2) >= flat) continue;
    const [p, q, r]: IAutoMovieVector3[] = corners[second]!;
    const centroid: IAutoMovieVector3 = scale(add(add(p!, q!), r!), 1 / 3);
    edges.push({
      a: point(side.a),
      b: point(side.b),
      convex:
        dot(
          subtract(centroid, corners[first]![0]!),
          n1,
        ) < 0,
    });
  }

  // 3. Each triangle's edges within reach that are nearest to some point of
  // it. The distance to a segment is convex, so its largest value over a
  // triangle is at a corner. An edge farther everywhere than another edge of
  // its kind is at its farthest is nearest nowhere.
  const segments = edges.map(({ a, b, convex }) => ({
    segment: prepareClosestSegment(a, b),
    end: b,
    distance: preparePointSegmentLength(a, b),
    convex,
  }));
  const nearEdges: (triangle: readonly IAutoMovieVector3[]) => number[] =
    prepareNearEdges(edges, reach);
  const triangles: number[][] = corners.map(
    (triangle: IAutoMovieVector3[]): number[] => {
      const candidates: number[] = nearEdges(triangle);
      if (candidates.length === 0) return [];
      const distanceToTriangle: ReturnType<
        typeof prepareSegmentTriangleDistance
      > = prepareSegmentTriangleDistance(triangle);
      const t0: IAutoMovieVector3 = triangle[0]!;
      const t1: IAutoMovieVector3 = triangle[1]!;
      const t2: IAutoMovieVector3 = triangle[2]!;
      let convexBound: number = reach;
      let concaveBound: number = reach;
      const near: [number, number][] = [];
      for (let i: number = 0; i < candidates.length; ++i) {
        const index: number = candidates[i]!;
        const { segment, end, distance, convex } = segments[index]!;
        const least: number = distanceToTriangle(segment, end);
        if (least > (convex ? convexBound : concaveBound)) continue;
        near.push([least, index]);
        const d0: number = distance(t0);
        const d1: number = distance(t1);
        const d2: number = distance(t2);
        const most: number = d0 > d1 ? (d0 > d2 ? d0 : d2) : d1 > d2 ? d1 : d2;
        if (convex) {
          if (most < convexBound) convexBound = most;
        } else if (most < concaveBound) {
          concaveBound = most;
        }
      }
      return near
        .filter(
          ([least, index]: [number, number]): boolean =>
            least <= (segments[index]!.convex ? convexBound : concaveBound),
        )
        .sort(
          (x: [number, number], y: [number, number]): number =>
            x[0] - y[0] || x[1] - y[1],
        )
        .map(([, index]: [number, number]): number => index);
    },
  );
  return { edges, triangles, reach };
}
