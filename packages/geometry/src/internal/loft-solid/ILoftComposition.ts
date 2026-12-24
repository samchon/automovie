import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";

/** Tree of lofted parts joined by unions and differences. */
export type ILoftComposition = ILoftComposition.IPart | ILoftComposition.IBlend;

export namespace ILoftComposition {
  export interface IPart {
    readonly type: "part";
    /** Share that the part keeps in a join, per vertex of the solid. Without it the share is whole. */
    readonly holds?: Float64Array;
    /** One over the widest round that leaves the folds of the skin open, per vertex of the solid. Without it no fold narrows a join. */
    readonly folds?: Float64Array;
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
    /** Greatest width of the transition between children. Beside a fold it is narrower. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly ILoftComposition[];
  }
  /** Distance to the whole tree and the parts that shape it there. */
  export interface IReading {
    distance: number;
    /** Share that the closest skin keeps in a join. */
    hold: number;
    /** One over the widest round that leaves the folds of the closest skin open. Zero without a fold. */
    fold: number;
    /** Weights sum to one. A part that is taken away weighs negative. */
    parts: { part: IPart; weight: number; reading: ILoftSolidReading }[];
  }
}
