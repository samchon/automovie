import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshPath,
  IAutoMovieMeshSectionChain,
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

import { measureTuplePlanarArea } from "../../internal/planar-area/measureTuplePlanarArea";
import { pointInTupleRing } from "../../internal/planar-intersection/pointInTupleRing";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryMeshExtract } from "./AutoMovieGeometryMeshExtract";

/**
 * Sections of a dense mesh on the planes of a path: one exact plane cut per
 * station (`AutoMovieGeometryMeshExtract.outline` on that station's own plane, so
 * a turned family needs no common axis), the outer piece holding the path
 * point, that loop's own plane readings and the family's neighbour jumps.
 *
 * Each section reports the loop's Newell vector direction and area centroid
 * read in its own plane, its four chart extents ({@link read}), each support
 * direction's crests and notches (the loop's points whose tangent is square to
 * that direction, from a persistence walk) and its reach from the path point.
 * A path's turn regularity is a property of the path itself and belongs to its
 * owner, not to these sampled planes.
 *
 * The jump check reads the holding loop's own values: an extent that leaves the
 * station-linear interpolation of its two neighbours by more than the tolerance
 * is flagged as a jump, so a neighbouring body in the same cut (a hand beside
 * the hip) does not flag the part.
 */
export namespace AutoMovieGeometryMeshPath {
  /**
   * Cut a mesh on every path plane and read each holding loop.
   *
   * @param mesh The mesh, millimetres.
   * @param planes The path planes by increasing station.
   * @param tolerance Jump tolerance, millimetres, the features' persistence and
   *   the extraction's own flag tolerance (0.5 by default).
   * @param bridge The extraction's outer-boundary bridge, millimetres (25 by
   *   default, `AutoMovieGeometryMeshExtract.outline`).
   * @returns One section per plane, in order.
   */
  export function cut(
    mesh: IAutoMovieMillimeterMesh,
    planes: readonly IAutoMovieMeshPath.IPlane[],
    tolerance: number = 0.5,
    bridge: number = 25,
  ): IAutoMovieMeshPath.ISection[] {
    const sections: IAutoMovieMeshPath.ISection[] = planes.map(
      (plane: IAutoMovieMeshPath.IPlane): IAutoMovieMeshPath.ISection => {
        const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
          plane.v,
          plane.u,
        );
        const cut: IAutoMovieMeshSectionCut =
          AutoMovieGeometryMeshExtract.outline(
            mesh,
            { origin: plane.origin, axes: [n, plane.u, plane.v] },
            [0],
            0,
            tolerance,
            bridge,
          )[0]!;
        const held: IAutoMovieMeshSectionChain | undefined = cut.outer.find(
          (l: IAutoMovieMeshSectionChain): boolean =>
            pointInTupleRing(l.points, 0, 0),
        );
        if (held === undefined)
          return {
            plane,
            pieces: cut.outer.length,
            loop: null,
            reading: null,
            normal: null,
            centroid: null,
            area: null,
            reach: null,
            flags: cut.flags,
            checks: [],
          };
        const world: AutoMovieVector3Tuple[] = held.points.map(
          ([a, b]: [number, number]): AutoMovieVector3Tuple =>
            AutoMovieGeometrySolidVector.add(
              plane.origin,
              AutoMovieGeometrySolidVector.add(
                AutoMovieGeometrySolidVector.scale(plane.u, a),
                AutoMovieGeometrySolidVector.scale(plane.v, b),
              ),
            ),
        );
        const vector: AutoMovieVector3Tuple = newell(world);
        const length: number = Math.hypot(...vector);
        return {
          plane,
          pieces: cut.outer.length,
          loop: held.points,
          reading: read(held.points, tolerance),
          normal:
            length === 0
              ? null
              : AutoMovieGeometrySolidVector.scale(vector, 1 / length),
          centroid: centroid(world),
          area: length / 2,
          reach: Math.max(
            ...held.points.map(([a, b]: [number, number]): number =>
              Math.hypot(a, b),
            ),
          ),
          flags: cut.flags,
          checks: [],
        };
      },
    );

    // Jumps on the holding loop's own values.
    const names: string[] = ["+u", "-u", "+v", "-v"];
    /** Read a section's extent `k`, or null if absent. */
    function value(s: IAutoMovieMeshPath.ISection, k: number): number | null {
      return s.reading === null ? null : s.reading.extents[k]!;
    }
    for (let i: number = 1; i + 1 < sections.length; ++i)
      for (let k: number = 0; k < names.length; ++k) {
        const [p, c, q] = [
          value(sections[i - 1]!, k),
          value(sections[i]!, k),
          value(sections[i + 1]!, k),
        ];
        if (p === null || c === null || q === null) continue;
        const s0: number = planes[i - 1]!.station;
        const s1: number = planes[i]!.station;
        const s2: number = planes[i + 1]!.station;
        const deviation: number = c - (p + ((q - p) * (s1 - s0)) / (s2 - s0));
        if (Math.abs(deviation) > tolerance)
          sections[i]!.checks.push(
            `jump ${names[k]}: ${deviation.toFixed(3)} mm`,
          );
      }
    return sections;
  }

  /**
   * Read a closed chart loop's extents, touch offsets and features about the
   * chart origin.
   *
   * @param loop Closed loop, chart millimetres, last point not repeated,
   *   holding the origin.
   * @param tolerance The features' persistence, millimetres (0.5 by default).
   * @returns The reading.
   */
  export function read(
    loop: readonly (readonly [number, number])[],
    tolerance: number = 0.5,
  ): IAutoMovieMeshPath.IReading {
    let iu: [number, number] = [0, 0];
    let iv: [number, number] = [0, 0];
    for (let i: number = 1; i < loop.length; ++i) {
      if (loop[i]![0] > loop[iu[0]]![0]) iu = [i, iu[1]];
      if (loop[i]![0] < loop[iu[1]]![0]) iu = [iu[0], i];
      if (loop[i]![1] > loop[iv[0]]![1]) iv = [i, iv[1]];
      if (loop[i]![1] < loop[iv[1]]![1]) iv = [iv[0], i];
    }
    const extents: [number, number, number, number] = [
      loop[iu[0]]![0],
      loop[iu[1]]![0],
      loop[iv[0]]![1],
      loop[iv[1]]![1],
    ];
    const touch: [number, number, number, number] = [
      loop[iu[0]]![1],
      loop[iu[1]]![1],
      loop[iv[0]]![0],
      loop[iv[1]]![0],
    ];
    const found: IAutoMovieMeshPath.IFeature[][] = DIRECTIONS.map(
      (d: AutoMovieVector2Tuple): IAutoMovieMeshPath.IFeature[] =>
        features(loop, d, tolerance),
    );
    return {
      extents,
      touch,
      features: found as IAutoMovieMeshPath.IReading["features"],
    };
  }

  /**
   * The Newell vector of a closed 3D polygon: its vector area, doubled.
   *
   * @param points Closed polygon, last point not repeated.
   * @returns The vector; its components are twice the polygon's projected areas
   *   on the coordinate planes, so for a planar polygon its direction is the
   *   plane normal (by the points' winding) and its length twice the area.
   */
  export function newell(
    points: readonly AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple {
    const out: AutoMovieVector3Tuple = [0, 0, 0];
    for (let i: number = 0; i < points.length; ++i) {
      const p: AutoMovieVector3Tuple = points[i]!;
      const q: AutoMovieVector3Tuple = points[(i + 1) % points.length]!;
      out[0] += (p[1] - q[1]) * (p[2] + q[2]);
      out[1] += (p[2] - q[2]) * (p[0] + q[0]);
      out[2] += (p[0] - q[0]) * (p[1] + q[1]);
    }
    return out;
  }

  /**
   * The area centroid of a closed planar 3D polygon, read in its own plane.
   *
   * @param points Closed planar polygon, last point not repeated.
   * @returns The centroid, millimetres, or null when the polygon has no area
   *   (fewer than three points or a zero Newell vector): no area centroid
   *   exists then.
   */
  export function centroid(
    points: readonly AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple | null {
    const n: AutoMovieVector3Tuple = newell(points);
    const length: number = Math.hypot(...n);
    if (length === 0 || points.length < 3) return null;
    const unit: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
      n,
      1 / length,
    );
    const o: AutoMovieVector3Tuple = points[0]!;
    let weight: number = 0;
    let sum: AutoMovieVector3Tuple = [0, 0, 0];
    for (let i: number = 1; i + 1 < points.length; ++i) {
      const a: AutoMovieVector3Tuple = points[i]!;
      const b: AutoMovieVector3Tuple = points[i + 1]!;
      const w: number =
        AutoMovieGeometrySolidVector.dot(
          AutoMovieGeometrySolidVector.cross(
            AutoMovieGeometrySolidVector.sub(a, o),
            AutoMovieGeometrySolidVector.sub(b, o),
          ),
          unit,
        ) / 2;
      weight += w;
      sum = AutoMovieGeometrySolidVector.add(
        sum,
        AutoMovieGeometrySolidVector.scale(
          AutoMovieGeometrySolidVector.add(
            o,
            AutoMovieGeometrySolidVector.add(a, b),
          ),
          w / 3,
        ),
      );
    }
    return AutoMovieGeometrySolidVector.scale(sum, 1 / weight);
  }

  /** The four support directions, `+u`, `-u`, `+v`, `-v`. */
  const DIRECTIONS: readonly AutoMovieVector2Tuple[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  /**
   * Find a closed loop's crests and notches facing `d`, by phase from `-pi`.
   *
   * A hysteresis walk of `h = p . d` from the global maximum keeps alternating
   * extrema differing by at least the tolerance; each keeps its kind when its
   * outward normal, by the loop's winding, faces `d`.
   */
  function features(
    loop: readonly (readonly [number, number])[],
    d: AutoMovieVector2Tuple,
    tolerance: number,
  ): IAutoMovieMeshPath.IFeature[] {
    const N: number = loop.length;
    if (N < 3) return [];
    /** Read loop point `i`'s height along `d`. */
    function h(i: number): number {
      return loop[i]![0] * d[0] + loop[i]![1] * d[1];
    }
    const winding: number = measureTuplePlanarArea(loop) > 0 ? 1 : -1;
    let start: number = 0;
    for (let i: number = 1; i < N; ++i) if (h(i) > h(start)) start = i;
    const turns: IFeaturesTurn[] = [{ index: start, kind: "crest" }];
    let seeking: "min" | "max" = "min";
    let candidate: number = start;
    for (let k: number = 1; k <= N; ++k) {
      const i: number = (start + k) % N;
      if (seeking === "min") {
        if (h(i) < h(candidate)) candidate = i;
        else if (h(i) - h(candidate) >= tolerance) {
          turns.push({ index: candidate, kind: "notch" });
          seeking = "max";
          candidate = i;
        }
      } else if (h(i) > h(candidate)) candidate = i;
      else if (h(candidate) - h(i) >= tolerance) {
        turns.push({ index: candidate, kind: "crest" });
        seeking = "min";
        candidate = i;
      }
    }
    const out: IAutoMovieMeshPath.IFeature[] = [];
    for (const turn of turns) {
      const a: readonly [number, number] = loop[(turn.index + N - 1) % N]!;
      const b: readonly [number, number] = loop[(turn.index + 1) % N]!;
      const t: AutoMovieVector2Tuple = [b[0] - a[0], b[1] - a[1]];
      const normal: AutoMovieVector2Tuple = [winding * t[1], -winding * t[0]];
      if (normal[0] * d[0] + normal[1] * d[1] <= 0) continue;
      const p: readonly [number, number] = loop[turn.index]!;
      out.push({ kind: turn.kind, point: [p[0], p[1]], value: h(turn.index) });
    }
    return out.sort(
      (
        x: IAutoMovieMeshPath.IFeature,
        y: IAutoMovieMeshPath.IFeature,
      ): number =>
        Math.atan2(x.point[1], x.point[0]) - Math.atan2(y.point[1], y.point[0]),
    );
  }

  /** A kept extremum's loop index and kind. */
  interface IFeaturesTurn {
    index: number;
    kind: "crest" | "notch";
  }
}
