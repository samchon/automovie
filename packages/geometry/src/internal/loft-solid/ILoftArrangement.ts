import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";

/** Tree of sketched parts, each standing at one place, before any of them is lofted. */
export type ILoftArrangement = ILoftArrangement.IPart | ILoftArrangement.IBlend;

export namespace ILoftArrangement {
  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly sketch: ILoftSolidSketch;
    /** Place at which the part stands. Null means as it is drawn. */
    readonly frame: ILoftFrame | null;
  }

  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    readonly radius: number;
    readonly detail?: number;
    /** Widest gap between skins facing each other that the children fill. */
    readonly room: number;
    readonly children: readonly ILoftArrangement[];
  }
}
