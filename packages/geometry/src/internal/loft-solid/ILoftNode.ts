import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";

/** Tree of sketched parts, unions and differences. */
export type ILoftNode = ILoftNode.IPart | ILoftNode.IBlend;

export namespace ILoftNode {
  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly sketch: ILoftSolidSketch;
    /**
     * Every place at which the part stands, as a reflection and turns give them.
     * Without one it stands as it is drawn. In a blend the places count as children
     * beside each other. Elsewhere they join in an edge.
     */
    readonly places?: readonly ILoftFrame[];
  }

  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition between children. Zero leaves an edge. */
    readonly radius: number;
    /**
     * Optional local cell-size ceiling along this operation's active transition
     * boundary, independent of each child solid's own sampling `detail`.
     * Clamped conservatively to at least one quarter of the local part detail.
     */
    readonly detail?: number;
    readonly children: readonly ILoftNode[];
  }
}
