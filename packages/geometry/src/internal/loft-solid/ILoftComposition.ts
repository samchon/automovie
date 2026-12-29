import type { ILoftFrame } from "./ILoftFrame";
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
    /** Place at which the part stands. Null means as it is drawn. */
    readonly frame: ILoftFrame | null;
    /**
     * Node of the solid's hierarchy that holds every triangle in reach. The
     * whole solid has the root, zero. Null means that the part fills the place.
     */
    readonly root: number | null;
    /**
     * Compact list of BVH leaf nodes within `reach` of `middle`, when pruned.
     * Avoids descending internal BVH nodes for local queries inside the cell.
     */
    readonly leaves?: Int32Array;
    /** Maximum local distance from `middle` for which `leaves` holds all touching triangles. */
    readonly reach?: number;
    /** Nearest triangle index at `middle`, used as an initial upper bound seed for BVH pruning. */
    readonly hint?: number;
    /** Certified open-ball radius around `middle` free of solid triangles, skipping redundant winding ray casts. */
    readonly middleClear?: number;
    /**
     * Middle of the place, in the part's own coordinates, and the winding number
     * there. A part that belongs to no place yet has none.
     */
    readonly middle?: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
  }
  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /**
     * Greatest width of the transition between children. Beside a fold it is narrower. Zero leaves
     * an edge, but for skins that face each other so closely that no cell fits between them.
     */
    readonly radius: number;
    /**
     * Optional local cell-size ceiling along this operation's active transition
     * boundary, clamped conservatively to at least one quarter of the local part detail.
     */
    readonly detail?: number;
    /** What `measureLoftRoom` finds, kept where a composition is read many times. */
    readonly room?: number;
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
