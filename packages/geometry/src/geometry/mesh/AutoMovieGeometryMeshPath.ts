import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieMeshSectionChain,
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

import { measureTuplePlanarArea } from "../../internal/planar-area/measureTuplePlanarArea";
import { placeInRing } from "../../internal/planar-outline/placeInRing";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieMeshPath } from "../surface/IAutoMovieMeshPath";
import { AutoMovieGeometryMeshExtract } from "./AutoMovieGeometryMeshExtract";
import { atan2Binary64, hypotBinary64 } from "../../internal/binary64/binary64Operations";

/**
 * Sections of a dense mesh on the planes of a path: one exact plane cut per
 * station (`AutoMovieGeometryMeshExtract.outline` on that station's own plane, so
 * a turned family needs no common axis), the outer piece holding the path
 * point, that loop's own plane readings and the family's neighbour jumps.
 *
 * Each section reports the loop's Newell vector direction and area centroid
 * read in its own plane, its extents along the requested support directions and
 * the conic shoulders between them ({@link read}), each support direction's crests and notches (the
 * loop's points whose tangent is square to that direction, from a persistence
 * walk) and its reach from the path point. A caller that follows guides from
 * section to section climbs to each one's hill ({@link ascend}) and reads the
 * sectors between them split at their shoulder bars ({@link pieces}). A
 * path's turn regularity is a property of the path itself and belongs to
 * its owner (the axis and its analytic jet), not to these sampled planes.
 *
 * The jump check reads the holding loop's own values: an extent, or a sector's
 * shoulder point (rho times its corner reach, millimetres), that leaves the
 * station-linear interpolation of its two neighbours by more than the requested
 * jump is flagged. Another loop of the same cut, of a body beside the part, does
 * not flag the part.
 */
export namespace AutoMovieGeometryMeshPath {
  /**
   * Cut a mesh on every path plane and read each holding loop.
   *
   * @param mesh The mesh, millimetres.
   * @param planes The path planes by increasing station.
   * @param options Support directions, features' persistence, and the jump and
   *   the bridge when they are asked for.
   * @returns One section per plane, in order.
   */
  export function cut(
    mesh: IAutoMovieMillimeterMesh,
    planes: readonly IAutoMovieMeshPath.IPlane[],
    options: IAutoMovieMeshPath.ICutOptions,
  ): IAutoMovieMeshPath.ISection[] {
    const { directions, persistence, jump, bridge } = options;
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
            { bridge },
          )[0]!;
        const held: IAutoMovieMeshSectionChain | undefined = cut.outer.find(
          (l: IAutoMovieMeshSectionChain): boolean =>
            placeInRing([0, 0], l.points) > 0,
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
        const length: number = hypotBinary64(vector[0], vector[1], vector[2]);
        return {
          plane,
          pieces: cut.outer.length,
          loop: held.points,
          reading: read(held.points, directions, persistence),
          normal:
            length === 0
              ? null
              : AutoMovieGeometrySolidVector.scale(vector, 1 / length),
          centroid: centroid(world),
          area: length / 2,
          reach: Math.max(
            ...held.points.map(([a, b]: [number, number]): number =>
              hypotBinary64(a, b),
            ),
          ),
          flags: cut.flags,
          checks: [],
        };
      },
    );

    // Jumps on the holding loop's own values.
    if (jump === undefined) return sections;
    const names: string[] = [
      ...directions.map((d): string => d.join(",")),
      ...directions.map(
        (d, i): string =>
          `${d.join(",")} to ${directions[(i + 1) % directions.length]!.join(",")}`,
      ),
    ];
    /** Read a section's extent or sector value `k`, or null if absent. */
    function value(s: IAutoMovieMeshPath.ISection, k: number): number | null {
      if (s.reading === null) return null;
      if (k < directions.length) return s.reading.extents[k]!;
      const { rho, reach } = s.reading.sectors[k - directions.length]!;
      return rho === null || reach === null ? null : rho * reach;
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
        if (Math.abs(deviation) > jump)
          sections[i]!.checks.push(
            `jump ${names[k]}: ${deviation.toFixed(3)} mm`,
          );
      }
    return sections;
  }

  /**
   * Read a closed chart loop's extents, touch offsets and features along given
   * directions, and the conic sectors between them, about the chart origin.
   *
   * @param loop Closed loop, chart millimetres, last point not repeated,
   *   holding the origin.
   * @param directions Unit support directions by increasing angle, any number.
   * @param persistence Least height of a feature, millimetres.
   * @returns The reading.
   */
  export function read(
    loop: readonly (readonly [number, number])[],
    directions: readonly (readonly [number, number])[],
    persistence: number,
  ): IAutoMovieMeshPath.IReading {
    const farthest: (readonly [number, number])[] = directions.map(
      (d): readonly [number, number] => {
        let best: readonly [number, number] = loop[0]!;
        for (const p of loop) if (along(p, d) > along(best, d)) best = p;
        return best;
      },
    );
    const extents: number[] = farthest.map((p, i): number =>
      along(p, directions[i]!),
    );
    const all: Segment[] = loop.map(
      (p: readonly [number, number], i: number): Segment => [
        [p[0], p[1]],
        [loop[(i + 1) % loop.length]![0], loop[(i + 1) % loop.length]![1]],
      ],
    );
    return {
      extents,
      touch: farthest.map((p, i): number => along(p, tangent(directions[i]!))),
      features: directions.map((d): IAutoMovieMeshPath.IFeature[] =>
        features(loop, d, persistence),
      ),
      sectors: directions.map((d0, i): IAutoMovieMeshPath.ISector => {
        const j: number = (i + 1) % directions.length;
        const d1: readonly [number, number] = directions[j]!;
        const A: AutoMovieVector2Tuple | null = corner(
          d0,
          extents[i]!,
          d1,
          extents[j]!,
        );
        if (A === null) return { rho: null, reach: null };
        // The guides lie on the directions' own rays.
        const M: AutoMovieVector2Tuple = [
          (d0[0] * extents[i]! + d1[0] * extents[j]!) / 2,
          (d0[1] * extents[i]! + d1[1] * extents[j]!) / 2,
        ];
        return {
          rho: crossing(all, M, A)?.t ?? null,
          reach: hypotBinary64(A[0] - M[0], A[1] - M[1]),
        };
      }),
    };
  }

  /**
   * The hill of the support along a direction that holds a loop point: walk the
   * loop both ways from `start` while the support stays within the tolerance of
   * the best reached on that side, and return the higher of the two bests. A
   * dip deeper than the tolerance ends a side, so the walk stays on the hill it
   * began on (dips within the tolerance do not separate hills, as in the
   * features' persistence).
   *
   * @param loop Closed loop, chart millimetres, last point not repeated.
   * @param direction Unit support direction in the chart.
   * @param start The loop index to climb from.
   * @param tolerance The deepest dip the walk crosses, millimetres.
   * @returns The index of the hill's highest point.
   */
  export function ascend(
    loop: readonly (readonly [number, number])[],
    direction: readonly [number, number],
    start: number,
    tolerance: number,
  ): number {
    const N: number = loop.length;
    /** Read loop point `i`'s height along the direction. */
    function h(i: number): number {
      return along(loop[i]!, direction);
    }
    let best: number = start;
    for (const step of [1, N - 1]) {
      let top: number = start;
      for (
        let k: number = 1, i: number = (start + step) % N;
        k < N;
        ++k, i = (i + step) % N
      ) {
        if (h(i) < h(top) - tolerance) break;
        if (h(i) > h(top)) top = i;
      }
      if (h(top) > h(best)) best = top;
    }
    return best;
  }

  /**
   * The sectors between given guides, each split at its shoulder bar.
   *
   * @param loop Closed loop, chart millimetres, last point not repeated,
   *   holding the origin.
   * @param directions Unit support directions by increasing angle.
   * @param guides The loop index of each direction's guide, in the same order.
   * @returns One piece pair per direction, from its guide to the next one's. A
   *   pair of directions half a turn or more apart has no shoulder bar.
   */
  export function pieces(
    loop: readonly (readonly [number, number])[],
    directions: readonly (readonly [number, number])[],
    guides: readonly number[],
  ): IAutoMovieMeshPath.IPiece[] {
    const N: number = loop.length;
    const step: number = measureTuplePlanarArea(loop) > 0 ? 1 : N - 1;
    /** Copy loop point `i`. */
    function at(i: number): AutoMovieVector2Tuple {
      return [loop[i]![0], loop[i]![1]];
    }
    /** List the arc's segments from index a to b by phase, each along it. */
    function arc(a: number, b: number): Segment[] {
      const out: Segment[] = [];
      for (let i: number = a; i !== b; i = (i + step) % N)
        out.push([at(i), at((i + step) % N)]);
      return out;
    }
    return directions.map((d0, q): IAutoMovieMeshPath.IPiece => {
      const next: number = (q + 1) % directions.length;
      const d1: readonly [number, number] = directions[next]!;
      const segments: Segment[] = arc(guides[q]!, guides[next]!);
      const g0: AutoMovieVector2Tuple = at(guides[q]!);
      const g1: AutoMovieVector2Tuple = at(guides[next]!);
      const M: AutoMovieVector2Tuple = [
        (g0[0] + g1[0]) / 2,
        (g0[1] + g1[1]) / 2,
      ];
      const A: AutoMovieVector2Tuple | null = corner(
        d0,
        along(g0, d0),
        d1,
        along(g1, d1),
      );
      const hit: ICrossing | null =
        A === null ? null : crossing(segments, M, A);
      if (A === null || hit === null)
        return {
          split: null,
          angle: null,
          shoulders: [null, null],
          reach: [null, null],
        };
      const S: AutoMovieVector2Tuple = [
        M[0] + hit.t * (A[0] - M[0]),
        M[1] + hit.t * (A[1] - M[1]),
      ];
      const [from, to]: Segment = segments[hit.index]!;
      const T: AutoMovieVector2Tuple = [to[0] - from[0], to[1] - from[1]];
      const first: [number | null, number | null] = piece(
        g0,
        tangent(d0),
        S,
        T,
        [...segments.slice(0, hit.index), [from, S]],
      );
      const second: [number | null, number | null] = piece(
        S,
        T,
        g1,
        tangent(d1),
        [[S, to], ...segments.slice(hit.index + 1)],
      );
      return {
        split: S,
        angle: atan2Binary64(T[1], T[0]),
        shoulders: [first[0], second[0]],
        reach: [first[1], second[1]],
      };
    });
  }

  /**
   * Read a conic shoulder between two supplied tangents on an ordered source
   * arc.
   *
   * @param arc Actual chart points from the first contact through the last.
   * @param start Tangent at the first contact, oriented along the arc.
   * @param end Tangent at the last contact, oriented along the arc.
   * @returns The signed, dimensionless shoulder and the corner reach in
   *   millimetres. The reach can be known even when the arc misses the
   *   crossing.
   */
  export function shoulder(
    arc: readonly AutoMovieVector2Tuple[],
    start: AutoMovieVector2Tuple,
    end: AutoMovieVector2Tuple,
  ): [number | null, number | null] {
    if (arc.length < 2) return [null, null];
    return piece(
      arc[0]!,
      start,
      arc[arc.length - 1]!,
      end,
      arc
        .slice(1)
        .map(
          (point: AutoMovieVector2Tuple, i: number): Segment => [
            arc[i]!,
            point,
          ],
        ),
    );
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
    const length: number = hypotBinary64(n[0], n[1], n[2]);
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

  /** Read a point's height along a direction. */
  function along(
    p: readonly [number, number],
    d: readonly [number, number],
  ): number {
    return p[0] * d[0] + p[1] * d[1];
  }

  /** Turn a support direction a quarter turn, along a loop of growing phase. */
  function tangent(d: readonly [number, number]): AutoMovieVector2Tuple {
    return [-d[1], d[0]];
  }

  /**
   * Find where the support lines `x . d0 = e0` and `x . d1 = e1` meet, or null
   * when the second direction is no less than half a turn ahead of the first.
   *
   * Both directions are unit vectors whose components are rounded, so the sine
   * between them is known within {@link PARALLEL}. Within it they are parallel.
   */
  function corner(
    d0: readonly [number, number],
    e0: number,
    d1: readonly [number, number],
    e1: number,
  ): AutoMovieVector2Tuple | null {
    const turn: number = d0[0] * d1[1] - d0[1] * d1[0];
    if (turn <= PARALLEL) return null;
    return [(e0 * d1[1] - e1 * d0[1]) / turn, (e1 * d0[0] - e0 * d1[0]) / turn];
  }

  /**
   * Read one conic piece's shoulder and reach on its sub-arc.
   *
   * The control point is where the end tangents meet, `P0 + a T0 = P2 - b T2`,
   * with `a, b > 0`; the shoulder is the sub-arc's outermost crossing of the
   * segment from the chord midpoint toward it. Null with its first cause.
   */
  function piece(
    P0: AutoMovieVector2Tuple,
    T0: AutoMovieVector2Tuple,
    P2: AutoMovieVector2Tuple,
    T2: AutoMovieVector2Tuple,
    segments: readonly Segment[],
  ): [number | null, number | null] {
    const den: number = T0[0] * T2[1] - T0[1] * T2[0];
    if (den === 0) return [null, null];
    const d: AutoMovieVector2Tuple = [P2[0] - P0[0], P2[1] - P0[1]];
    const a: number = (d[0] * T2[1] - d[1] * T2[0]) / den;
    const b: number = (T0[0] * d[1] - T0[1] * d[0]) / den;
    if (a <= 0 || b <= 0) return [null, null];
    const A: AutoMovieVector2Tuple = [P0[0] + a * T0[0], P0[1] + a * T0[1]];
    const M: AutoMovieVector2Tuple = [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2];
    const reach: number = hypotBinary64(A[0] - M[0], A[1] - M[1]);
    return [crossing(segments, M, A)?.t ?? null, reach];
  }

  /**
   * Find a closed loop's crests and notches facing `d`, by phase from `-pi`.
   *
   * A hysteresis walk of `h = p . d` from the global maximum keeps alternating
   * extrema differing by at least the tolerance; each keeps its kind when its
   * outward normal, by the loop's winding, faces `d`.
   */
  function features(
    loop: readonly (readonly [number, number])[],
    d: readonly [number, number],
    tolerance: number,
  ): IAutoMovieMeshPath.IFeature[] {
    const N: number = loop.length;
    if (N < 3) return [];
    /** Read loop point `i`'s height along `d`. */
    function h(i: number): number {
      return along(loop[i]!, d);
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
        atan2Binary64(x.point[1], x.point[0]) - atan2Binary64(y.point[1], y.point[0]),
    );
  }

  /**
   * Find the outermost crossing `t` in [-1, 1] of `M + t (A - M)`, or null.
   *
   * Returns the crossed segment's index too; a zero-length segment is never
   * crossed.
   */
  function crossing(
    segments: readonly Segment[],
    M: AutoMovieVector2Tuple,
    A: AutoMovieVector2Tuple,
  ): ICrossing | null {
    const d: AutoMovieVector2Tuple = [A[0] - M[0], A[1] - M[1]];
    let best: ICrossing | null = null;
    segments.forEach(([p, q]: Segment, i: number): void => {
      const e: AutoMovieVector2Tuple = [q[0] - p[0], q[1] - p[1]];
      const den: number = d[0] * e[1] - d[1] * e[0];
      if (den === 0) return;
      const w: AutoMovieVector2Tuple = [p[0] - M[0], p[1] - M[1]];
      const t: number = (w[0] * e[1] - w[1] * e[0]) / den;
      const s: number = (w[0] * d[1] - w[1] * d[0]) / den;
      if (
        s >= 0 &&
        s <= 1 &&
        t >= -1 &&
        t <= 1 &&
        (best === null || t > best.t)
      )
        best = { t, index: i };
    });
    return best;
  }

  /** A kept extremum's loop index and kind. */
  interface IFeaturesTurn {
    index: number;
    kind: "crest" | "notch";
  }

  /** The outermost crossing's share and segment index. */
  interface ICrossing {
    t: number;
    index: number;
  }
}

/**
 * Sine between two unit directions that rounding alone can give.
 *
 * Each component is off by at most one unit in the last place, which is at most
 * `EPSILON` times its size. The two products of the cross product then carry
 * `2 EPSILON` each from their factors and half of one from their own rounding, and
 * the difference another half. The sizes of the products add up to at most 1.
 */
const PARALLEL: number = 4 * Number.EPSILON;

/** A polyline segment in chart millimetres, start then end. */
type Segment = readonly [AutoMovieVector2Tuple, AutoMovieVector2Tuple];
