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

  /** Tree of parts, unions, differences and inlays. */
  export type INode = IPart | IBlend | IInlay;

  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly sketch: ISketch;
    /** Reflect the part across the plane x = 0. */
    readonly mirrored: boolean;
  }

  export interface IBlend {
    /**
     * A difference takes every later child away from the first. A merge joins
     * overlapping pieces of one surface by the trust of their sketches.
     */
    readonly type: "union" | "difference" | "merge";
    /**
     * Width of the round transition between children. Zero leaves an edge. In a
     * merge, children whose distances differ by much more do not mix. It is
     * never zero.
     */
    readonly radius: number;
    readonly children: readonly INode[];
  }

  /** A node that stands for another one inside a region. */
  export interface IInlay {
    readonly type: "inlay";
    /** Width of the passage on either side of the region's border. */
    readonly radius: number;
    /** The body, the region it gives up and what stands there instead. */
    readonly children: readonly [body: INode, region: INode, inlay: INode];
  }

  /** Loft every part, combine them and mesh the result once. */
  export function mesh(tree: INode): IMesh {
    // A part and its reflection share one loft.
    const solids: Map<ISketch, ILoftSolid> = new Map();
    const compose = (node: INode): ILoftComposition => {
      if (node.type === "inlay") {
        const [body, region, inlay] = node.children;
        return { ...node, children: [compose(body), compose(region), compose(inlay)] };
      }
      if (node.type !== "part") return { ...node, children: node.children.map(compose) };
      const { name, sketch, mirrored } = node;
      let solid: ILoftSolid | undefined = solids.get(sketch);
      if (!solid) solids.set(sketch, (solid = prepareLoftSolid(sketch)));
      return { type: "part", name, solid, mirrored };
    };
    return contourLoftComposition(compose(tree));
  }
}
