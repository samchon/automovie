import type { IBodyShare } from "./IBodyShare";

/** A change over time as fixed sums of the controls that it runs through. */
export interface IBodyCurve {
  /** Increasing in time. A cubic runs from one to the next, and the change is constant outside of them. */
  readonly nodes: readonly IBodyCurve.INode[];
  /** What a time, or the left limit of it, takes of the controls. */
  read(time: number, left: boolean): IBodyShare[];
}

/** Companion types of {@link IBodyCurve}. */
export namespace IBodyCurve {
  /** A value that the curve runs through. */
  export interface IControl {
    readonly time: number;
    /** The side of a jump on which it stands, null where one value serves both sides. */
    readonly side: "left" | "right" | null;
  }
  export interface INode {
    readonly time: number;
    /** The control whose value it has, null where the change is zero. */
    readonly control: number | null;
    /** Its rate as a sum of controls. */
    readonly rate: readonly { readonly control: number; readonly weight: number }[];
  }
}
