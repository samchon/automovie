import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";

/** Tree of lofted parts joined by unions, differences and inlays. */
export type ILoftComposition =
  | ILoftComposition.IPart
  | ILoftComposition.IBlend
  | ILoftComposition.IInlay;

export namespace ILoftComposition {
  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly solid: ILoftSolid;
    /** Reflect the part across the plane x = 0. */
    readonly mirrored: boolean;
  }
  export interface IBlend {
    /**
     * A difference takes every later child away from the first. A merge joins
     * overlapping pieces of one surface.
     */
    readonly type: "union" | "difference" | "merge";
    /**
     * Width of the transition between children. Zero leaves an edge. In a merge,
     * children whose distances differ by much more do not mix. It is never zero.
     */
    readonly radius: number;
    readonly children: readonly ILoftComposition[];
  }
  export interface IInlay {
    readonly type: "inlay";
    /** Width of the passage on either side of the region's border. */
    readonly radius: number;
    /** The body, the region it gives up and what stands there instead. */
    readonly children: readonly [body: ILoftComposition, region: ILoftComposition, inlay: ILoftComposition];
  }
  /** Distance to the whole tree and the parts that shape it there. */
  export interface IReading {
    distance: number;
    /** Weights sum to one. A part that is taken away weighs negative. */
    parts: { part: IPart; weight: number; reading: ILoftSolidReading }[];
  }
}
