import type {
  IAutoMovieLinkBody,
  IAutoMovieMotionSupport,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePlanarHull } from "../math/AutoMovieEnginePlanarHull";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Measure static support from link masses and world contact points.
 */
export namespace AutoMovieEngineMotionSupport {
  /**
   * Prepare the placement of link mass centres in world space.
   *
   * Apply each link's world scale, rotation and translation to its declared
   * centre. Skip massless bodies. A positive mass needs a declared centre.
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
    const placed: ILinkMass<Link>[] = [];
    for (const body of bodies) {
      if (body.body.mass === 0) continue;
      const centre: IAutoMovieVector3 | null = body.body.centerOfMass;
      if (centre === null) {
        const link: Link = body.link;
        return (): IAutoMovieMotionSupport.IFailure => ({
          success: false,
          reason: `the body of link ${link} declares no centre of mass`,
        });
      }
      placed.push({
        link: body.link,
        mass: body.body.mass,
        centre: { ...centre },
      });
    }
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
      return { success: true, value };
    };
  }

  /**
   * Prepare the total mass of point masses and its centre: the mass-weighted
   * mean of their centres.
   *
   * See Drake `a09e1934c7ef`, `multibody/tree/multibody_tree.cc`,
   * `MultibodyTree::CalcCenterOfMassPositionInWorld`.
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
   * Prepare the convex hull of planted contacts projected onto world XZ.
   *
   * The vertices run counter-clockwise in the `(x, z)` coordinate plane, which
   * is clockwise seen from above. Points on a straight edge are dropped except
   * its ends. One contact gives one vertex and two give a segment. The
   * vertices are fresh copies of the chosen contacts, heights kept.
   *
   * @returns A reader of planted contact points in world metres.
   */
  export function preparePolygon(): (
    contacts: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] {
    const hull: (contacts: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEnginePlanarHull.prepareVertices("x", "z");
    return (contacts: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
      hull(contacts).map(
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
   * @param polygon Convex vertices in order, as the hull reader returns them.
   * @returns The reader of the point, usually a centre of mass, whose height is
   *   ignored: the margin, metres.
   */
  export function prepareMargin(
    polygon: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => number {
    if (polygon.length === 0) return (): number => -Infinity;
    const origin: IAutoMovieVector3 = polygon[0]!;
    let area: number = 0;
    const edges: IEdge[] = [];
    for (let i: number = 0; i < polygon.length; ++i) {
      const a: IAutoMovieVector3 = polygon[i]!;
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;
      const span: number = ex * ex + ez * ez;
      // Translate the shoelace sum to the first vertex before multiplying.
      area += (a.x - origin.x) * ez - (a.z - origin.z) * ex;
      edges.push({ x: a.x, z: a.z, ex, ez, span, length: Math.sqrt(span) });
    }
    const side: number = Math.sign(area);
    return (point: IAutoMovieVector3): number => {
      if (side !== 0) {
        let nearest: number = Infinity;
        for (const { x, z, ex, ez, length } of edges) {
          if (length === 0) continue;
          const distance: number =
            (side * (ex * (point.z - z) - ez * (point.x - x))) / length;
          if (distance < 0) {
            nearest = distance;
            break;
          }
          nearest = Math.min(nearest, distance);
        }
        if (nearest >= 0) return nearest;
      }
      let outside: number = Infinity;
      for (const { x, z, ex, ez, span } of edges) {
        const px: number = point.x - x;
        const pz: number = point.z - z;
        const u: number =
          span === 0 ? 0 : Math.min(1, Math.max(0, (px * ex + pz * ez) / span));
        outside = Math.min(outside, Math.hypot(px - u * ex, pz - u * ez));
      }
      return 0 - outside;
    };
  }
}

/** A positive mass and its centre in the associated link's frame. */
interface ILinkMass<Link extends string> {
  link: Link;
  mass: number;
  centre: IAutoMovieVector3;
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
