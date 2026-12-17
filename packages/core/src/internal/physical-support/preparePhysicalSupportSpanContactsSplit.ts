import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import { solveXpbdDualActiveSet } from "../active-set-solver/solveXpbdDualActiveSet";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { preparePlanarPolygonSignedDistance } from "../planar-polygon/preparePlanarPolygonSignedDistance";
import type { IPhysicalSupportSpanContactsSplitAtPlace } from "./IPhysicalSupportSpanContactsSplitAtPlace";
import type { IPhysicalSupportSpanContactsSplitEdge } from "./IPhysicalSupportSpanContactsSplitEdge";
import type { IPhysicalSupportSpanContactsSplitInside } from "./IPhysicalSupportSpanContactsSplitInside";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";
import type { IPhysicalSupportSpanContactsSplitPoint } from "./IPhysicalSupportSpanContactsSplitPoint";
import { toPhysicalSupportSpanContactsLocal } from "./toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "./toPhysicalSupportSpanContactsWorld";

/**
 * Prepare least-norm nonnegative weights placing the points' mean at a pivot.
 *
 * Solves sum w = 1 and sum w d = pivot - mean over centred points d, each
 * equality as opposite rows, with `solveXpbdDualActiveSet`. The pivot is
 * projected into the hull first. On the boundary, within 1e-9 of the spread,
 * only the face's points carry it: at a vertex they share evenly, on an edge
 * they split as on a line. Collinear points take the clamped coordinate along
 * the line; a single point takes all.
 */
export function preparePhysicalSupportSpanContactsSplit(
  points: readonly IPhysicalSupportSpanContactsSplitPoint[],
): (pivot: IPhysicalSupportSpanContactsSplitPivot) => number[] {
  const n: number = points.length;
  if (n === 0) return () => [];
  if (n === 1) return () => [1];
  const cx: number = points.reduce((s, p) => s + p.x, 0) / n;
  const cz: number = points.reduce((s, p) => s + p.z, 0) / n;
  const dx: number[] = points.map((p) => p.x - cx);
  const dz: number[] = points.map((p) => p.z - cz);
  const sxx: number = dx.reduce((s, v) => s + v * v, 0);
  const szz: number = dz.reduce((s, v) => s + v * v, 0);
  const sxz: number = dx.reduce((s, v, i) => s + v * dz[i]!, 0);
  const det: number = sxx * szz - sxz * sxz;
  const trace: number = sxx + szz;
  if (trace <= 0) return () => points.map(() => 1 / n);
  const tolerance: number = 1e-9 * Math.sqrt(trace);

  // The points at a place, sharing evenly.
  function at(
    place: IPhysicalSupportSpanContactsSplitAtPlace,
  ): number[] | undefined {
    const near: boolean[] = points.map(
      (p) => Math.hypot(p.x - place.x, p.z - place.z) <= tolerance,
    );
    const count: number = near.filter(Boolean).length;
    return count > 0 ? near.map((v) => (v ? 1 / count : 0)) : undefined;
  }

  // The program: the equality rows, the plane's two coordinates or the line's
  // one, whose values the pivot gives, and the nonnegative shares.
  const diagonal: number[] = points.map(() => 1);
  const linear: number[] = points.map(() => 0);
  const indices: number[] = points.map((_, i) => i);
  const unit: AutoMovieCorePhysics.ISolveXpbdDualActiveSetRow[] = [
    { indices, weights: points.map(() => -1), value: -1 },
    { indices, weights: diagonal, value: 1 },
  ];
  const nonnegative: AutoMovieCorePhysics.ISolveXpbdDualActiveSetRow[] =
    points.map((_, i) => ({
      indices: [i],
      weights: [1],
      value: 0,
    }));
  function prepareSolve(
    axes: readonly number[][],
  ): (
    values: readonly number[],
    pivot: IPhysicalSupportSpanContactsSplitPivot,
  ) => number[] {
    const opposite: number[][] = axes.map((weights) => weights.map((v) => -v));
    return (values, pivot) => {
      const solved = solveXpbdDualActiveSet({
        diagonal,
        linear,
        equalities: [],
        inequalities: [
          ...unit,
          ...values.flatMap((
            value,
            i,
          ): AutoMovieCorePhysics.ISolveXpbdDualActiveSetRow[] => [
            { indices, weights: opposite[i]!, value: -value },
            { indices, weights: axes[i]!, value },
          ]),
          ...nonnegative,
        ],
        prefer: [],
      });
      // The pivot lies in the points' hull, so the program is feasible.
      if (solved === null)
        throw new Error(
          `AutoMovieCorePhysicalSupportSpanContacts.loads: no split of ${JSON.stringify(
            points,
          )} at ${JSON.stringify(pivot)}.`,
        );
      return solved.primal;
    };
  }

  if (det > 1e-12 * trace * trace) {
    const locals: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = points.map(
      (p) => toPhysicalSupportSpanContactsLocal(p),
    );
    const polygon: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      locals,
    );
    const within: (
      p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ) => boolean = preparePlanarPolygonInside(polygon);
    const project: (
      p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
      preparePlanarPolygonProject(polygon, within);
    const signed: (p: AutoMovieCorePhysicalPlanarPolygon.IPoint) => number =
      preparePlanarPolygonSignedDistance(polygon);
    const edges: IPhysicalSupportSpanContactsSplitEdge[] = polygon.map((
      a,
      i,
    ): IPhysicalSupportSpanContactsSplitEdge => {
      const b: AutoMovieCorePhysicalPlanarPolygon.IPoint =
        polygon[(i + 1) % polygon.length]!;
      const length: number = Math.hypot(b.x - a.x, b.y - a.y);
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      const face: number[] = locals.flatMap((l, index) =>
        Math.abs((x * (l.y - a.y) - y * (l.x - a.x)) / length) <= tolerance
          ? [index]
          : [],
      );
      const facePoints = face.map((index) => points[index]!);
      // Recur only for a smaller face while preparing. A full-width tolerance
      // band follows the previous deferred path.
      const split = face.length < points.length
        ? preparePhysicalSupportSpanContactsSplit(facePoints)
        : (pivot: IPhysicalSupportSpanContactsSplitPivot) => preparePhysicalSupportSpanContactsSplit(facePoints)(pivot);
      return { a, x, y, length, face, split };
    });
    const solve = prepareSolve([dx, dz]);
    return (pivot: IPhysicalSupportSpanContactsSplitPivot): number[] => {
      const local: AutoMovieCorePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
        pivot,
      );
      const inside: IPhysicalSupportSpanContactsSplitInside = within(local)
        ? pivot
        : toPhysicalSupportSpanContactsWorld(project(local));

      // On the boundary: the face's points alone.
      const q: AutoMovieCorePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
        inside,
      );
      if (signed(q) > -tolerance) {
        const vertex: number[] | undefined = at(inside);
        if (vertex) return vertex;
        let edge: IPhysicalSupportSpanContactsSplitEdge | undefined;
        let best: number = Number.POSITIVE_INFINITY;
        for (let i: number = 0; i < edges.length; i++) {
          const candidate: IPhysicalSupportSpanContactsSplitEdge = edges[i]!;
          const distance: number = Math.abs(
            (candidate.x * (q.y - candidate.a.y) -
              candidate.y * (q.x - candidate.a.x)) /
              candidate.length,
          );
          if (distance < best) {
            best = distance;
            edge = candidate;
          }
        }
        const { face, split }: IPhysicalSupportSpanContactsSplitEdge = edge!;
        const shares: number[] = split(inside);
        const out: number[] = points.map(() => 0);
        face.forEach((i, k) => (out[i] = shares[k]!));
        return out;
      }
      const atX: number = inside.x - cx;
      const atZ: number = inside.z - cz;
      return solve([atX, atZ], pivot);
    };
  }
  const ux: number = Math.sqrt(sxx / trace) * (sxz < 0 ? -1 : 1);
  const uz: number = Math.sqrt(szz / trace);
  const s: number[] = dx.map((v, i) => v * ux + dz[i]! * uz);
  const solve = prepareSolve([s]);
  const ends: readonly [number, number] = [Math.min(...s), Math.max(...s)];
  const shares = ends.map((end) => {
    const near = s.map((v) => Math.abs(v - end) <= tolerance);
    const count: number = near.filter(Boolean).length;
    return near.map((v) => (v ? 1 / count : 0));
  });
  return (pivot: IPhysicalSupportSpanContactsSplitPivot): number[] => {
    const ps: number = (pivot.x - cx) * ux + (pivot.z - cz) * uz;
    const clamped: number = Math.min(ends[1], Math.max(ends[0], ps));

    // At an end of the line: the points there.
    const end: number = ends.findIndex(
      (e) => Math.abs(clamped - e) <= tolerance,
    );
    if (end >= 0) return [...shares[end]!];
    return solve([clamped], pivot);
  };
}
