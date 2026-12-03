import { AutoMovieEnginePhysicalOneStepCaptureRegion } from "./AutoMovieEnginePhysicalOneStepCaptureRegion";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/**
 * The support pieces of a push response for a body of any number of planted
 * limbs: the support polygon, the support left while a limb swings, the
 * one-step capture region on a polygon, and the weight's split over the planted
 * contacts. None of them branches on a limb count or an anatomy; the stepping
 * limbs, their order and timing come from the body's authored footfall pattern
 * (`IAutoMovieFootfallPattern`), not from here.
 *
 * Points are world floor points (x, z), metres; polygons are in
 * `AutoMovieEnginePhysicalPlanarPolygon`'s frame of the world-aligned
 * {@link WORLD}.
 */
export namespace AutoMovieEnginePhysicalSupportSpanContacts {
  /** The world-aligned frame every polygon here is in. */
  export const WORLD: AutoMovieEnginePhysicalPlanarPolygon.IFrame = {
    origin: { x: 0, z: 0 },
    forward: { x: 0, z: 1 },
  };

  /** A planted limb's contact on the floor. */
  export interface IContact {
    /** The limb's support endpoint bone (an `IAutoMovieFootfallPattern` limb). */
    bone: string;

    /** Its floor witnesses, world x and z; one point for a point contact. */
    points: readonly IContactPoint[];
  }

  /** A planted contact's share of the weight. */
  export interface ILoad {
    /** The contact's bone. */
    bone: string;

    /** Its share of m g at the pivot, the shares summing to one. */
    share: number;
  }

  /**
   * The support polygon: the convex hull of the planted contacts' witnesses.
   *
   * @param contacts The planted contacts, any number.
   * @returns The hull, in the frame of {@link WORLD}.
   */
  export function hull(contacts: readonly IContact[]): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return AutoMovieEnginePhysicalPlanarPolygon.hull(
      contacts.flatMap(
        (contact: IContact): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =>
          contact.points.map(
            (p: { x: number; z: number }): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
              toLocal(p),
          ),
      ),
    );
  }

  /**
   * The support left while a limb swings: the hull of the other contacts.
   *
   * @param contacts The planted contacts.
   * @param swing The swinging limb's bone.
   * @returns The hull without it.
   */
  export function remaining(
    contacts: readonly IContact[],
    swing: string,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return hull(
      contacts.filter((contact: IContact): boolean => contact.bone !== swing),
    );
  }

  /** A disc the swinging limb can reach, in the frame of {@link WORLD}. */
  export interface IReach {
    /** Its centre. */
    center: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its radius, metres. */
    radius: number;
  }

  /**
   * IHMC's one-step capture region on the support left while a limb swings, one
   * rule for every body: the raw region of the remaining polygon
   * (`AutoMovieEnginePhysicalOneStepCaptureRegion.raw`,
   * `OneStepCaptureRegionCalculator.calculateCaptureRegion` l.165-218, which
   * takes any convex support polygon) cut by every reach disc in place of the
   * biped's side fan (l.220-231), as the quadruped's step adjustment bounds an
   * adjusted step about its nominal one (IHMC 201903
   * `QuadrupedStepAdjustmentController.computeStepAdjustment` l.143-150). Each
   * disc is the polygon of its circle's `MAX_CAPTURE_REGION_POLYGON_POINTS - 1`
   * points, as the reference samples its reachable fan (l.102-123). With the
   * capture point inside the support the region is the discs' intersection
   * alone.
   *
   * @param input The remaining support polygon and the capture point, in the
   *   frame of {@link WORLD}, the pendulum's rate, per second, and the discs
   *   the swinging limb can reach.
   * @returns The reader of the region, in the frame of {@link WORLD}, with a
   *   swing time left, seconds; empty when there is none.
   */
  export function prepareCaptureRegion(
    input: ICaptureRegionInput,
  ): (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    return prepareCaptureRegionAt<undefined>(
      input.polygon,
      input.omega,
      input.reach,
    )(input.capture, undefined);
  }

  /** Bind a stance and its reach limits before reading its changing capture point. */
  export function prepareCaptureRegionAt<State>(
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    omega: number,
    reach: readonly IReachAt<State>[],
  ): (
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    state: State,
  ) => (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
    if (reach.length === 0) return () => () => [];
    const count: number =
      AutoMovieEnginePhysicalOneStepCaptureRegion.MAX_CAPTURE_REGION_POLYGON_POINTS -
      1;
    const discs = reach.map(({ center, radius }) => {
      const offsets = Array.from({ length: count }, (_, i) => ({
        x: radius * Math.cos((2 * Math.PI * i) / count),
        y: radius * Math.sin((2 * Math.PI * i) / count),
      }));
      function place(at: AutoMovieEnginePhysicalPlanarPolygon.IPoint) {
        const vertices = AutoMovieEnginePhysicalPlanarPolygon.hull(
          offsets.map((p) => ({ x: at.x + p.x, y: at.y + p.y })),
        );
        return {
          vertices,
          clip: AutoMovieEnginePhysicalPlanarPolygon.prepareIntersect(vertices),
        };
      }
      if (typeof center === "function") return (state: State) => place(center(state));
      const fixed = place(center);
      return (): typeof fixed => fixed;
    });
    const at = AutoMovieEnginePhysicalOneStepCaptureRegion.prepareRawAt(
      Math.max(...reach.map(({ radius }) => radius)),
    )(polygon);
    return (capture, state) => {
      const read = at({ capture, omega });
      const placed = discs.map((disc) => disc(state));
      const first = placed[0]!.vertices;
      const clip = placed.map((disc) => disc.clip);
      const others = clip.slice(1);
      return (remaining) => {
        const raw = read(remaining);
        let region = raw ?? first;
        for (const intersect of raw === undefined ? others : clip) {
          if (region.length === 0) return [];
          region = intersect(region);
        }
        return region;
      };
    };
  }

  /**
   * The weight m g at the pivot split over the planted contacts, as IHMC
   * distributes contact force over nonnegative basis magnitudes rho >= 0 under
   * a minimum rho weight (`WrenchMatrixCalculator`): the shares w of least
   * norm, min |w|^2, with sum w_i = 1, sum w_i p_i = pivot over the contacts'
   * centroids and w_i >= 0, solved by `solveXpbdDualActiveSet`. A pivot outside
   * the contacts' hull is projected onto it first; contacts on a line keep the
   * line's coordinate only, so two share by the pivot's place between them; one
   * takes everything.
   *
   * @param contacts The planted contacts.
   * @returns The reader of each contact's share, in input order, from the
   *   pivot, world x and z; it throws when the solver fails on the feasible
   *   program, with the inputs.
   */
  export function prepareLoads(
    contacts: readonly IContact[],
  ): (pivot: ILoadsPivot) => ILoad[] {
    const split: (pivot: ISplitPivot) => number[] = prepareSplit(
      contacts.map(mean),
    );
    return (pivot: ILoadsPivot): ILoad[] => {
      const shares: number[] = split(pivot);
      return contacts.map(
        (contact: IContact, i: number): ILoad => ({
          bone: contact.bone,
          share: shares[i]!,
        }),
      );
    };
  }

  /** One element of `points` of `IContact`. */
  export interface IContactPoint {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }

  /** The `input` argument of `prepareCaptureRegion`. */
  export interface ICaptureRegionInput {
    /** The remaining support polygon, in the frame of {@link WORLD}. */
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];

    /** The capture point, in the frame of {@link WORLD}. */
    capture: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The discs the swinging limb can reach. */
    reach: readonly IReach[];
  }

  /** A reach limit whose radius is fixed and centre may move with the body. */
  export interface IReachAt<State> extends Omit<IReach, "center"> {
    center:
      | AutoMovieEnginePhysicalPlanarPolygon.IPoint
      | ((state: State) => AutoMovieEnginePhysicalPlanarPolygon.IPoint);
  }

  /** The pivot of `prepareLoads`'s reader. */
  export interface ILoadsPivot {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }
}

/*
 * A contact's witnesses' centroid.
 */
function mean(
  contact: AutoMovieEnginePhysicalSupportSpanContacts.IContact,
): IMeanResult {
  const n: number = Math.max(1, contact.points.length);
  return {
    x: contact.points.reduce((sum, p) => sum + p.x, 0) / n,
    z: contact.points.reduce((sum, p) => sum + p.z, 0) / n,
  };
}

/*
 * The least-norm nonnegative weights w with sum w = 1 and sum w d = pivot -
 * mean over the centred points d: the equalities as pairs of opposite rows
 * and w_i >= 0, for `solveXpbdDualActiveSet`. The pivot is projected into the
 * points' hull first. A pivot on the hull's boundary, within 1e-9 of the
 * points' spread, is carried by the boundary's face alone, since a convex
 * combination on a supporting line weights only the points on it: at a
 * vertex the points there share evenly, the least norm among them, and on an
 * edge the points on its line split as on a line. On a line the coordinate
 * along it alone, clamped to the points' span; at one point, one.
 */
function prepareSplit(
  points: readonly ISplitPoint[],
): (pivot: ISplitPivot) => number[] {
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
  function at(place: ISplitAtPlace): number[] | undefined {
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
  const unit: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [
    { indices, weights: points.map(() => -1), value: -1 },
    { indices, weights: diagonal, value: 1 },
  ];
  const nonnegative: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] =
    points.map((_, i) => ({
      indices: [i],
      weights: [1],
      value: 0,
    }));
  function prepareSolve(
    axes: readonly number[][],
  ): (values: readonly number[], pivot: ISplitPivot) => number[] {
    const opposite: number[][] = axes.map((weights) => weights.map((v) => -v));
    return (values, pivot) => {
      const solved = AutoMovieEnginePhysics.solveXpbdDualActiveSet({
        diagonal,
        linear,
        equalities: [],
        inequalities: [
          ...unit,
          ...values.flatMap((value, i): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] => [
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
          `AutoMovieEnginePhysicalSupportSpanContacts.loads: no split of ${JSON.stringify(
            points,
          )} at ${JSON.stringify(pivot)}.`,
        );
      return solved.primal;
    };
  }

  if (det > 1e-12 * trace * trace) {
    const locals: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = points.map(
      (p) => toLocal(p),
    );
    const polygon: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      locals,
    );
    const within: (
      p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => boolean = AutoMovieEnginePhysicalPlanarPolygon.prepareInside(polygon);
    const project: (
      p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      AutoMovieEnginePhysicalPlanarPolygon.prepareProject(polygon, within);
    const signed: (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => number =
      AutoMovieEnginePhysicalPlanarPolygon.prepareSignedDistance(polygon);
    const edges: ISplitEdge[] = polygon.map((a, i): ISplitEdge => {
      const b: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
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
        ? prepareSplit(facePoints)
        : (pivot: ISplitPivot) => prepareSplit(facePoints)(pivot);
      return { a, x, y, length, face, split };
    });
    const solve = prepareSolve([dx, dz]);
    return (pivot: ISplitPivot): number[] => {
      const local: AutoMovieEnginePhysicalPlanarPolygon.IPoint = toLocal(pivot);
      const inside: ISplitInside = within(local)
        ? pivot
        : toWorld(project(local));

      // On the boundary: the face's points alone.
      const q: AutoMovieEnginePhysicalPlanarPolygon.IPoint = toLocal(inside);
      if (signed(q) > -tolerance) {
        const vertex: number[] | undefined = at(inside);
        if (vertex) return vertex;
        let edge: ISplitEdge | undefined;
        let best: number = Number.POSITIVE_INFINITY;
        for (let i: number = 0; i < edges.length; i++) {
          const candidate: ISplitEdge = edges[i]!;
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
        const { face, split }: ISplitEdge = edge!;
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
  return (pivot: ISplitPivot): number[] => {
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

/*
 * The readers of the world-aligned frame.
 */
const toLocal: (
  point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
  AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(
    AutoMovieEnginePhysicalSupportSpanContacts.WORLD,
  );
const toWorld: (
  point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysicalPlanarPolygon.IWorldResult =
  AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(
    AutoMovieEnginePhysicalSupportSpanContacts.WORLD,
  );

interface IMeanResult {
  x: number;
  z: number;
}

interface ISplitPoint {
  x: number;
  z: number;
}

interface ISplitPivot {
  x: number;
  z: number;
}

interface ISplitAtPlace {
  x: number;
  z: number;
}

interface ISplitInside {
  x: number;
  z: number;
}

interface ISplitEdge {
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  length: number;
  face: readonly number[];
  split(pivot: ISplitPivot): number[];
}
