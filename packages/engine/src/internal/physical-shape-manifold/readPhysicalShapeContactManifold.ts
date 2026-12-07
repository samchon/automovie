import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieEnginePhysicsContactTypes,
} from "../../physics/AutoMovieEnginePhysicsContactTypes";
import type { IFlat } from "./IFlat";
import { hull } from "./hull";
import { intersect } from "./intersect";
import { perpendicular } from "./perpendicular";
import { prepareHeight } from "./prepareHeight";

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
  const nx: number = normal.x;
  const ny: number = normal.y;
  const nz: number = normal.z;
  const ux: number = u.x;
  const uy: number = u.y;
  const uz: number = u.z;
  const wx: number = ny * uz - nz * uy;
  const wy: number = nz * ux - nx * uz;
  const wz: number = nx * uy - ny * ux;

  const firstLen: number = first.length;
  const firstFlat: IFlat[] = new Array<IFlat>(firstLen);
  for (let i: number = 0; i < firstLen; i++) {
    const p: IAutoMovieVector3 = first[i]!;
    firstFlat[i] = {
      x: p.x * ux + p.y * uy + p.z * uz,
      y: p.x * wx + p.y * wy + p.z * wz,
    };
  }
  const secondLen: number = second.length;
  const secondFlat: IFlat[] = new Array<IFlat>(secondLen);
  for (let i: number = 0; i < secondLen; i++) {
    const p: IAutoMovieVector3 = second[i]!;
    secondFlat[i] = {
      x: p.x * ux + p.y * uy + p.z * uz,
      y: p.x * wx + p.y * wy + p.z * wz,
    };
  }
  const a: IFlat[] = hull(firstFlat, band);
  const b: IFlat[] = hull(secondFlat, band);
  const patch: IFlat[] = intersect(a, b, band);
  const patchLen: number = patch.length;
  const result: AutoMovieEnginePhysicsContactTypes.IPoint[] =
    new Array<AutoMovieEnginePhysicsContactTypes.IPoint>(patchLen);
  for (let i: number = 0; i < patchLen; i++) {
    const v: IFlat = patch[i]!;
    const px: number = ux * v.x + wx * v.y;
    const py: number = uy * v.x + wy * v.y;
    const pz: number = uz * v.x + wz * v.y;
    const p: IAutoMovieVector3 = { x: px, y: py, z: pz };
    const hA: number = firstHeight(p);
    const hB: number = secondHeight(p);
    result[i] = {
      pointA: {
        x: px + nx * hA,
        y: py + ny * hA,
        z: pz + nz * hA,
      },
      pointB: {
        x: px + nx * hB,
        y: py + ny * hB,
        z: pz + nz * hB,
      },
    };
  }
  return result;
}
