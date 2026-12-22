import type { ILoftComposition } from "../../internal/loft-solid/ILoftComposition";
import type { ILoftMesh } from "../../internal/loft-solid/ILoftMesh";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";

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
      if (node.type !== "part") return { ...node, children: node.children.map(compose) };
      const { name, sketch, mirrored } = node;
      let solid: ILoftSolid | undefined = solids.get(sketch);
      if (!solid) solids.set(sketch, (solid = prepareLoftSolid(sketch)));
      return { type: "part", name, solid, mirrored, root: 0 };
    };
    return contourLoftComposition(compose(tree), symmetric);
  }
}
