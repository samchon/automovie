import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftComposition } from "../../internal/loft-solid/ILoftComposition";
import type { ILoftMesh } from "../../internal/loft-solid/ILoftMesh";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { shareLoftSkin } from "../../internal/loft-solid/shareLoftSkin";

/**
 * Closed bodies assembled from separately lofted parts.
 *
 * Each part is a closed loft through its own sketches. Unions and differences
 * combine the parts, and one closed mesh is cut from the result.
 */
export namespace AutoMovieGeometryLoftAssembly {
  /** Closed sketches of one part and the two points that close its ends. */
  export type ISketch = ILoftSolidSketch;

  /** Closed triangle mesh with the part and the place on it of every vertex. */
  export type IMesh = ILoftMesh;

  /** Tree of parts, unions and differences. */
  export type INode = IPart | IBlend;

  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly sketch: ISketch;
    /** Reflect the part across the plane x = 0. */
    readonly mirrored: boolean;
  }

  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition between children. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly INode[];
  }

  /**
   * Loft every part, combine them and mesh the result once.
   *
   * @param symmetric The whole tree is its own reflection across x = 0. The mesh
   *   is then one half and its exact reflection, at half the cost.
   */
  export function mesh(tree: INode, symmetric: boolean = false): IMesh {
    // A part and its reflection share one loft.
    const solids: Map<ISketch, ILoftSolid> = new Map();
    const compose = (node: INode): ILoftComposition => {
      if (node.type !== "part")
        return { ...node, children: node.children.map(compose) };
      const { name, sketch, mirrored } = node;
      let solid: ILoftSolid | undefined = solids.get(sketch);
      if (!solid) solids.set(sketch, (solid = prepareLoftSolid(sketch)));
      return { type: "part", name, solid, mirrored, root: 0 };
    };
    return contourLoftComposition(shareLoftSkin(compose(tree)), symmetric);
  }

  /** Prepare the signed distance of points to one part, negative inside. */
  export function prepareDistance(
    sketch: ISketch,
  ): (
    point: AutoMovieVector3Tuple,
  ) => number {
    const solid: ILoftSolid = prepareLoftSolid(sketch);
    return ([x, y, z]) => readLoftSolid({ solid, root: 0 }, x, y, z)!.distance;
  }

  /**
   * Find the fewest sketches of a part, and the fewest points round all of them,
   * whose loft stays within a tolerance of the dropped ones in either direction.
   *
   * @param options `mirror` keeps the reflection of the sketches or of the
   *   points of every sketch. `pinned` points stay, as corners do. `prominence`
   *   keeps the landmarks too: the sketches where the part is widest or
   *   narrowest and the points farthest from its middle or nearest to it, where
   *   the radius rises and falls by that much. `slack` adds a deviation of its own
   *   to every point of every sketch, for skin that nothing shows.
   * @returns Indices of the sketches and points that stay, in order, and their
   *   places, moved within the tolerance to where the curves fit best.
   */
  export function reduce(
    sketch: ISketch, tolerance: number,
    options: {
      readonly mirror?: "rows" | "points"; readonly pinned?: readonly number[]; readonly prominence?: number;
      readonly slack?: readonly (readonly number[])[];
    } = {},
  ): { rows: number[]; points: number[]; places: AutoMovieVector3Tuple[][] } {
    return reduceLoftSketch(sketch, tolerance, options);
  }
}
