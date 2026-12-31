/** A length that an edge of one surface shares with an edge or a face of the other one, in the plane of touch. */
export interface ISurfaceLinePart {
  /** Unit direction from its first end to its second one. */
  readonly direction: readonly [number, number];
  /** Its first end, metres from the place of the gap. */
  readonly from: readonly [number, number];
  /** Metres. */
  readonly length: number;
  readonly ends: readonly [ISurfaceLinePart.IEnd, ISurfaceLinePart.IEnd];
}
export namespace ISurfaceLinePart {
  /** What bounds the length at one end. */
  export interface IEnd {
    /** The end of the edge itself (`line`), a border of the other feature (`base`), or `none` where the next part goes on. */
    readonly type: "line" | "base" | "none";
    /** Outward unit normal of that border in the plane, zero for all else. */
    readonly gu: number;
    readonly gv: number;
    /** Sine of the angle between the border and the length, 1 for all else. */
    readonly sine: number;
  }
}
