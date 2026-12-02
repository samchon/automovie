import type {
  IAutoMovieLinkBody,
  IAutoMovieMotionSupport,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePlanarHull } from "../math/AutoMovieEnginePlanarHull";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Static support for any entity: its centre of mass over its link bodies, the
 * polygon its planted effectors span on the ground, and how far inside that
 * polygon the centre stands.
 */
export namespace AutoMovieEngineMotionSupport {
  /**
   * Prepare the placing of each link body's mass at its centre in the world.
   *
   * Each body's declared centre of mass, in its link's frame, is carried by
   * that link's world frame. A massless body, such as the one
   * `AutoMovieEngineEntity.fromModel` gives an articulated link that only
   * carries drawn parts, contributes nothing to a centre of mass and is
   * skipped exactly, whatever its centre. A body with mass whose centre is
   * left to the geometry (`centerOfMass: null`) is refused rather than
   * guessed at its link's origin, because the error would move the support
   * margin silently.
   *
   * @param bodies The link bodies, each massless or with a positive mass.
   * @returns The reader of the world frame of a link at the sampled second: the
   *   world point masses of the bodies with mass, in `bodies` order, or a
   *   refusal naming the first body with mass but no declared centre.
   */
  export function prepareMasses<Link extends string>(
    bodies: readonly IAutoMovieLinkBody<Link>[],
  ): (
    frame: (link: Link) => IAutoMovieTransform,
  ) =>
    | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass[]>
    | IAutoMovieMotionSupport.IFailure {
    const placed: { link: Link; mass: number; centre: IAutoMovieVector3 }[] =
      [];
    let failure: IAutoMovieMotionSupport.IFailure | null = null;
    for (const body of bodies) {
      if (body.body.mass === 0) continue;
      const centre: IAutoMovieVector3 | null = body.body.centerOfMass;
      if (centre === null) {
        failure = {
          success: false,
          reason: `the body of link ${body.link} declares no centre of mass`,
        };
        break;
      }
      placed.push({ link: body.link, mass: body.body.mass, centre });
    }
    const refused: IAutoMovieMotionSupport.IFailure | null = failure;
    return (
      frame: (link: Link) => IAutoMovieTransform,
    ):
      | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass[]>
      | IAutoMovieMotionSupport.IFailure => {
      const value: IAutoMovieMotionSupport.IMass[] = placed.map(
        ({ link, mass, centre }): IAutoMovieMotionSupport.IMass => ({
          mass,
          centre: spatialFrame.preparePoint(frame(link))(centre),
        }),
      );
      return refused ?? { success: true, value };
    };
  }

  /**
   * Prepare the total mass of point masses and its centre: the mass-weighted
   * mean of their centres.
   *
   * @returns The reader of world point masses, each positive: the total at its
   *   centre, or a refusal for no mass.
   */
  export function prepareCentre(): (
    masses: readonly IAutoMovieMotionSupport.IMass[],
  ) =>
    | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass>
    | IAutoMovieMotionSupport.IFailure {
    return (
      masses: readonly IAutoMovieMotionSupport.IMass[],
    ):
      | IAutoMovieMotionSupport.ISuccess<IAutoMovieMotionSupport.IMass>
      | IAutoMovieMotionSupport.IFailure => {
      let mass: number = 0;
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (const point of masses) {
        mass += point.mass;
        x += point.mass * point.centre.x;
        y += point.mass * point.centre.y;
        z += point.mass * point.centre.z;
      }
      if (mass <= 0)
        return { success: false, reason: "no mass carries the centre" };
      return {
        success: true,
        value: { mass, centre: { x: x / mass, y: y / mass, z: z / mass } },
      };
    };
  }

  /**
   * The support polygon of planted contacts: the convex hull of their plan
   * positions on the ground, `x` and `z`.
   *
   * The vertices run counter-clockwise in the `(x, z)` coordinate plane, which
   * is clockwise seen from above. Points on a straight edge are dropped except
   * its ends. One contact gives one vertex and two give a segment. The
   * vertices are fresh copies of the chosen contacts, heights kept.
   *
   * @param contacts Planted contact points, world metres.
   * @returns The polygon's vertices.
   */
  export function polygon(
    contacts: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return AutoMovieEnginePlanarHull.prepareVertices("x", "z")(contacts).map(
      (vertex: IAutoMovieVector3): IAutoMovieVector3 => ({ ...vertex }),
    );
  }

  /**
   * Prepare the static stability margin of a point over a support polygon: its
   * plan distance to the polygon's boundary, positive inside and negative
   * outside (McGhee and Frank, "On the stability properties of quadruped creeping
   * gaits", Mathematical Biosciences 3, 1968).
   *
   * Inside a convex polygon the distance to the boundary is the least signed
   * distance to its edges' lines; outside it is the least distance to its
   * edge segments. A polygon of one or two vertices, or of collinear ones,
   * has no inside: the margin is minus the distance to it, 0 on it. An empty
   * polygon supports nothing, and the margin is `-Infinity`.
   *
   * @param polygon Convex vertices in order, as `polygon` returns them.
   * @returns The reader of the point, usually a centre of mass, whose height is
   *   ignored: the margin, metres.
   */
  export function prepareMargin(
    polygon: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => number {
    if (polygon.length === 0) return (): number => -Infinity;
    let sum: number = 0;
    for (let i: number = 0; i < polygon.length; ++i) {
      const a: IAutoMovieVector3 = polygon[i]!;
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      sum += a.x * b.z - b.x * a.z;
    }
    const area: number = sum;
    const side: number = Math.sign(area);
    const edges: IEdge[] = polygon.map(
      (a: IAutoMovieVector3, i: number): IEdge => {
        const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
        const ex: number = b.x - a.x;
        const ez: number = b.z - a.z;
        const span: number = ex * ex + ez * ez;
        return { x: a.x, z: a.z, ex, ez, span, length: Math.sqrt(span) };
      },
    );
    return (point: IAutoMovieVector3): number => {
      let inside: number = Infinity;
      let outside: number = Infinity;
      for (const { x, z, ex, ez, span, length } of edges) {
        const px: number = point.x - x;
        const pz: number = point.z - z;
        if (area !== 0)
          inside = Math.min(inside, (side * (ex * pz - ez * px)) / length);
        const u: number =
          span === 0 ? 0 : Math.min(1, Math.max(0, (px * ex + pz * ez) / span));
        outside = Math.min(outside, Math.hypot(px - u * ex, pz - u * ez));
      }
      return area !== 0 && inside >= 0 ? inside : 0 - outside;
    };
  }
}

/*
 * One edge of a support polygon in plan: its first end, its run, the run's
 * square and length.
 */
interface IEdge {
  x: number;
  z: number;
  ex: number;
  ez: number;
  span: number;
  length: number;
}
