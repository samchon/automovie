import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieEnginePhysicsContactTypes,
} from "../../physics/AutoMovieEnginePhysicsContactTypes";
import type { IFlat } from "./IFlat";
import { hull } from "./hull";
import { intersect } from "./intersect";
import { perpendicular } from "./perpendicular";
import { prepareHeight } from "./prepareHeight";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { scale } from "../vectors/vector3";

export function readPhysicalShapeContactManifold(
  band: number,
  first: readonly IAutoMovieVector3[],
  second: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): AutoMovieEnginePhysicsContactTypes.IPoint[] {
  /*
   * The contact manifold of two touching convex colliders along a known normal:
   * the points of the patch where they press, each with its witness on both
   * shapes.
   *
   * Each shape's contact feature is its support set along the normal (the first
   * shape's toward `n`, the second's toward `-n`): the vertices, axis ends or
   * centre within `band` metres of its support plane, a round shape's offset by
   * its radius along the normal. Both features are projected onto the plane
   * perpendicular to `n`, each projection is reduced to its convex hull (Andrew's
   * monotone chain), and the patch is their intersection: the second polygon
   * clipped by the first (Sutherland and Hodgman 1974), a segment clipped to a
   * polygon or to a collinear segment, or the single point of a vertex feature.
   * This is the clipping construction of contact manifolds (Ericson, "Real-Time
   * Collision Detection", 2005, sec. 5.5; Gregorius, "Robust Contact Creation for
   * Physics Simulations", GDC 2015). Every patch vertex is lifted back along `n`
   * onto each feature: a face's plane, an edge's line or a vertex's height, so
   * each point's separation along `n` is the two features' gap there. Crossing
   * edges, which touch at one point, return no point: the caller keeps the
   * nearest-feature witnesses.
   * @param normal Unit world normal from the first shape toward the second.
   * @param band Depth below a support plane still counted as touching, metres.
   * @returns The patch points in hull order; empty for crossing edges.
   */
  const firstHeight: (p: IAutoMovieVector3) => number = prepareHeight(
    first,
    normal,
  );
  const secondHeight: (p: IAutoMovieVector3) => number = prepareHeight(
    second,
    normal,
  );
  const u: IAutoMovieVector3 = perpendicular(normal);
  const w: IAutoMovieVector3 = cross(normal, u);
  function flat(p: IAutoMovieVector3): IFlat {
    return {
      x: dot(p, u),
      y: dot(p, w),
    };
  }
  const a: IFlat[] = hull(first.map(flat), band);
  const b: IFlat[] = hull(second.map(flat), band);
  const patch: IFlat[] = intersect(a, b, band);
  return patch.map((v: IFlat): AutoMovieEnginePhysicsContactTypes.IPoint => {
    const p: IAutoMovieVector3 = add(
      scale(u, v.x),
      scale(w, v.y),
    );
    return {
      pointA: add(
        p,
        scale(normal, firstHeight(p)),
      ),
      pointB: add(
        p,
        scale(normal, secondHeight(p)),
      ),
    };
  });
}
