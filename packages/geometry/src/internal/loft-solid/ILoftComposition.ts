import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";

/** Tree of lofted parts joined by unions and differences. */
export type ILoftComposition = ILoftComposition.IPart | ILoftComposition.IBlend;

export namespace ILoftComposition {
  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly solid: ILoftSolid;
    /** Reflect the part across the plane x = 0. */
    readonly mirrored: boolean;
    /**
     * Node of the solid's hierarchy that holds every triangle in reach. The
     * whole solid has the root, zero. Null means that the part fills the place.
     */
    readonly root: number | null;
    /**
     * Middle of the place, before the part's reflection, and the winding number
     * there. A part that belongs to no place yet has none.
     */
    readonly middle?: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
  }
  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the transition between children. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly ILoftComposition[];
  }
  /** Distance to the whole tree and the parts that shape it there. */
  export interface IReading {
    distance: number;
    /** Weights sum to one. A part that is taken away weighs negative. */
    parts: { part: IPart; weight: number; reading: ILoftSolidReading }[];
  }
}
