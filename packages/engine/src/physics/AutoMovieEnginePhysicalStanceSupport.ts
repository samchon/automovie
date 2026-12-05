import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { preparePhysicalSupportFootprint } from "../internal/physical-balance/preparePhysicalSupportFootprint";
import { preparePhysicalSupportPoseLookup } from "../internal/physical-balance/preparePhysicalSupportPoseLookup";

/**
 * The stance's support polygons (`AutoMovieEnginePhysicalStanceBalance`): the
 * planted outlines, their shrinking by the margin, the shared support and its
 * clipping.
 */
export namespace AutoMovieEnginePhysicalStanceSupport {
  /**
   * Prepare the support polygon the stance holds its centre of pressure within,
   * read from the carriers' poses: the limbs' bearing faces
   * (`physicalSupportFootprint`) joined and shrunk by `MARGIN`. The controller
   * and the push bounds read the same one.
   */
  export function preparePolygon(
    profile: IAutoMoviePhysicalProfile,
    limbs: readonly IAutoMovieFootfallPattern.ILimb[],
    floor: number,
  ): (
    poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
  ) => IAutoMovieVector3[] {
    const shrink: (
      polygon: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = prepareShrink(
      AutoMovieEnginePhysicalStanceBalance.MARGIN,
    );
    const hullOf: (
      points: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
    const footprints = limbs.map((limb) =>
      preparePhysicalSupportFootprint(profile, limb, floor),
    );
    const lookup = preparePhysicalSupportPoseLookup(profile);
    return (
      poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
    ): IAutoMovieVector3[] => {
      const pose: AutoMovieEnginePhysicalBalanceTypes.PoseLookup =
        lookup(poses);
      return shrink(hullOf(footprints.flatMap((read) => read(pose))));
    };
  }

  /**
   * Prepare the support, which reads what the bearing feet can carry, each
   * foot's bearing set: a seated foot's
   * outline; an unseated foot that still bears, its edge where it bears now,
   * the vertices of its bearing face at its present pose (Koolen et al.,
   * Section III-B: the hull of the points in contact); its ankle point only
   * when that edge is unknown. Their vertices are the contact points the stance
   * may load, and the command's polygon is the union of them shrunk by `MARGIN`
   * (Pratt et al., M2V2, footnote 2); the union unshrunk, the hull, is the
   * support itself (`allocate`). The margin is kept on the whole support, not
   * on each foot, so a narrow foot (a heel point and a forefoot edge) keeps its
   * own vertices instead of collapsing to one point that bears no moment. A
   * foot with a bearing share under one is drawn that share of the way out from
   * the fully bearing feet's hull; an absent share is one.
   */
  export function prepareSupport(): <T>(
    feet: readonly ISupportFeetItem<T>[],
  ) => ISupportResult<T> {
    const shrink: (
      polygon: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = prepareShrink(
      AutoMovieEnginePhysicalStanceBalance.MARGIN,
    );
    const hullOf: (
      points: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
    return <T>(feet: readonly ISupportFeetItem<T>[]): ISupportResult<T> => {
      const drawn = feet.map(({ limb, outline, flat, ankle, edge }) => ({
      limb,
      points:
        flat > 0
          ? outline.map((vertex: IAutoMovieVector3) => ({ ...vertex }))
          : edge && edge.length > 0
            ? edge.map((vertex: IAutoMovieVector3) => ({ ...vertex }))
            : [{ ...ankle }],
    }));
    // The base of support is the hull of every bearing contact (Koolen et al.,
    // Section III-B): the seated feet's outlines as they are, and each edge
    // shortened by the margin along its length only, an edge being a line;
    // the margin then comes off that hull once, never off each foot, so a
    // narrow foot does not vanish on its own.
      const contacts: IAutoMovieVector3[][] = feet.map((foot, i: number) =>
        foot.flat > 0
          ? drawn[i]!.points
          : shorten(
              drawn[i]!.points,
              AutoMovieEnginePhysicalStanceBalance.MARGIN,
            ),
      );
    // A foot whose bearing share is ramping, leaving the stance or joining
    // it, has its contacts drawn from the fully bearing feet's hull toward
    // its own by that share, so the support and the command on it move
    // continuously through the transition (Feng et al. 2015, Section
    // II-B4; Herzog et al. 2016, Section 5.3).
      const full: IAutoMovieVector3[] = hullOf(
        contacts.filter((_, i: number) => (feet[i]!.bearing ?? 1) >= 1).flat(),
      );
      const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEnginePhysicalBalance.prepareNearest(full);
      const points: IAutoMovieVector3[] = contacts.flatMap(
        (list: IAutoMovieVector3[], i: number): IAutoMovieVector3[] => {
          const share: number = Math.max(0, Math.min(1, feet[i]!.bearing ?? 1));
          if (share >= 1 || full.length === 0) return list;
          return list.map((point: IAutoMovieVector3): IAutoMovieVector3 => {
            const near: IAutoMovieVector3 = nearest(point);
            return {
              x: near.x + (point.x - near.x) * share,
              y: point.y,
              z: near.z + (point.z - near.z) * share,
            };
          });
        },
      );
      const hull: IAutoMovieVector3[] = hullOf(points);
      return {
        feet: drawn,
        polygon: shrink(hull),
        hull,
      };
    };
  }

  /**
   * An edge's points shortened by a margin along its own length: the two points
   * farthest apart are moved toward each other by the margin each, meeting at
   * their middle when shorter than twice it; a single point stays.
   */
  export function shorten(
    points: readonly IAutoMovieVector3[],
    margin: number,
  ): IAutoMovieVector3[] {
    if (points.length < 2) return points.map((p) => ({ ...p }));
    let a: IAutoMovieVector3 = points[0]!;
    let b: IAutoMovieVector3 = points[0]!;
    let span: number = 0;
    for (const p of points)
      for (const q of points) {
        const d: number = Math.hypot(q.x - p.x, q.z - p.z);
        if (d > span) [a, b, span] = [p, q, d];
      }
    if (span <= 2 * margin) {
      const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(a, b),
        0.5,
      );
      return [middle];
    }
    const unit: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(b, a),
      1 / span,
    );
    return [
      AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(unit, margin)),
      AutoMovieEngineVector3.subtract(
        b,
        AutoMovieEngineVector3.scale(unit, margin),
      ),
    ];
  }

  /**
   * Prepare the shrinking by a margin, which reads a convex polygon shrunk by
   * it: each edge moved inward and the neighbours intersected; a polygon
   * narrower than twice the margin collapses to its vertices' mean.
   */
  export function prepareShrink(
    margin: number,
  ): (polygon: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] {
    const hullOf: (
      points: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
    return (polygon: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => {
      if (polygon.length < 3 || margin <= 0)
      return polygon.map((p) => ({ ...p }));
      const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        polygon.reduce(
          (sum: IAutoMovieVector3, p: IAutoMovieVector3) =>
            AutoMovieEngineVector3.add(sum, p),
          { x: 0, y: 0, z: 0 },
        ),
        1 / polygon.length,
      );
      const lines: IShrinkLine[] = polygon.map(
      (a: IAutoMovieVector3, i: number) => {
        const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
        const direction: IAutoMovieVector3 = {
          x: b.x - a.x,
          y: 0,
          z: b.z - a.z,
        };
        const length: number = Math.hypot(direction.x, direction.z) || 1;
        let normal: IAutoMovieVector3 = {
          x: -direction.z / length,
          y: 0,
          z: direction.x / length,
        };
        if ((mean.x - a.x) * normal.x + (mean.z - a.z) * normal.z < 0)
          normal = AutoMovieEngineVector3.scale(normal, -1);
        return {
          point: AutoMovieEngineVector3.add(
            a,
            AutoMovieEngineVector3.scale(normal, margin),
          ),
          direction,
        };
      },
    );
      const out: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < lines.length; i++) {
        const p: (typeof lines)[number] =
        lines[(i + lines.length - 1) % lines.length]!;
        const q: (typeof lines)[number] = lines[i]!;
        const cross: number =
        p.direction.x * q.direction.z - p.direction.z * q.direction.x;
        if (Math.abs(cross) < 1e-12) {
          out.push({ ...q.point });
          continue;
        }
        const t: number =
        ((q.point.x - p.point.x) * q.direction.z -
          (q.point.z - p.point.z) * q.direction.x) /
        cross;
        out.push({
          x: p.point.x + p.direction.x * t,
          y: mean.y,
          z: p.point.z + p.direction.z * t,
        });
      }
    // Collapsed: an inner point lies outside the original's centroid side.
      const hull: IAutoMovieVector3[] = hullOf(out);
      const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEnginePhysicalBalance.prepareNearest(polygon);
      const inside: boolean = hull.every(
      (point: IAutoMovieVector3) =>
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(nearest(point), point),
        ) < 1e-9,
    );
      return inside && hull.length >= 3 ? hull : [{ ...mean }];
    };
  }

  /**
   * The part of a convex polygon on a half-plane's side, (q - point) . normal
   *
   * > = 0, as a counter-clockwise hull (Sutherland and Hodgman 1974, one clipping
   * > edge).
   */
  export function prepareClip(): (
    polygon: readonly IAutoMovieVector3[],
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (
      polygon: readonly IAutoMovieVector3[],
      point: IAutoMovieVector3,
      normal: IAutoMovieVector3,
    ): IAutoMovieVector3[] => clipOn(hullOf, polygon, point, normal);
  }

  /**
   * A convex polygon's area centroid on the floor; its vertices' mean when it
   * has no area.
   */
  export function centroid(
    polygon: readonly IAutoMovieVector3[],
    floor: number,
  ): IAutoMovieVector3 {
    let area: number = 0;
    let x: number = 0;
    let z: number = 0;
    polygon.forEach((a: IAutoMovieVector3, i: number): void => {
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const cross: number = a.x * b.z - b.x * a.z;
      area += cross;
      x += (a.x + b.x) * cross;
      z += (a.z + b.z) * cross;
    });
    if (Math.abs(area) > 1e-12)
      return { x: x / (3 * area), y: floor, z: z / (3 * area) };
    const n: number = Math.max(1, polygon.length);
    return {
      x: polygon.reduce((sum, p) => sum + p.x, 0) / n,
      y: floor,
      z: polygon.reduce((sum, p) => sum + p.z, 0) / n,
    };
  }

  /** One element of the `feet` argument of `support`. */
  export interface ISupportFeetItem<T> {
    /** The caller's limb, returned with the foot's bearing set. */
    limb: T;

    /** The seated foot's outline, world metres. */
    outline: readonly IAutoMovieVector3[];

    /**
     * The bearing share in [0, 1]; under one draws the foot's contacts that
     * share of the way out from the fully bearing feet's hull. Absent is one.
     */
    bearing?: number;

    /**
     * The flatness share; above zero the foot bears on its outline, at zero on
     * its edge or ankle point.
     */
    flat: number;

    /**
     * The ankle point, world metres, the bearing set of an unseated foot whose
     * edge is unknown.
     */
    ankle: IAutoMovieVector3;

    /**
     * Where an unseated foot bears now: the vertices of its bearing face at its
     * present pose, world metres.
     */
    edge?: readonly IAutoMovieVector3[];
  }

  /** One element of `feet` of the result of `support`. */
  export interface ISupportResultFeetItem<T> {
    /** The caller's limb. */
    limb: T;

    /** The foot's bearing set, fresh copies, world metres. */
    points: IAutoMovieVector3[];
  }

  /** The result of `support`. */
  export interface ISupportResult<T> {
    /** Each foot's bearing set, in input order. */
    feet: ISupportResultFeetItem<T>[];

    /** The command's polygon: the hull shrunk by `MARGIN`. */
    polygon: IAutoMovieVector3[];

    /** The support itself, the hull of every bearing contact. */
    hull: IAutoMovieVector3[];
  }

  /*
   * One clip by a prepared hull reader.
   */
  function clipOn(
    hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[],
    polygon: readonly IAutoMovieVector3[],
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    function side(q: IAutoMovieVector3): number {
      return (q.x - point.x) * normal.x + (q.z - point.z) * normal.z;
    }
    const kept: IAutoMovieVector3[] = [];
    polygon.forEach((a: IAutoMovieVector3, i: number): void => {
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const sa: number = side(a);
      const sb: number = side(b);
      if (sa >= 0) kept.push({ ...a });
      if (sa >= 0 !== sb >= 0) {
        const t: number = sa / (sa - sb);
        kept.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y,
          z: a.z + (b.z - a.z) * t,
        });
      }
    });
    return hullOf(kept);
  }

  interface IShrinkLine {
    point: IAutoMovieVector3;
    direction: IAutoMovieVector3;
  }
}
