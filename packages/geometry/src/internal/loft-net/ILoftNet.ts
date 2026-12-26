/** Net of a join, whose vertices are places on its parts instead of points in space. */
export interface ILoftNet {
  readonly indices: Uint32Array;
  readonly vertices: readonly ILoftNet.IVertex[];
  /** Crossing of the two skins. */
  readonly curve: readonly ILoftNet.ICrossing[];
  /** Station of the driving part at which nothing moves any more. */
  readonly rest: number;
}
export namespace ILoftNet {
  /** A place where the driving part enters the other one. */
  export interface ICrossing {
    /** Share around the driving part, which it keeps for good. */
    readonly turn: number;
    readonly station: number;
    /** The same place on the other part. */
    readonly other: { readonly station: number; readonly turn: number };
  }
  export interface IVertex {
    /** Whether the driving part or the other one owns it. */
    readonly driving: boolean;
    readonly station: number;
    readonly turn: number;
    /** How far it stands above its owner's skin. */
    readonly height: number;
    /** Crossing that it follows, as a number between two of the curve, and how much of its way. */
    readonly along: number;
    readonly follows: number;
    /** Place on the part that does not own it, or null out of reach of the join. */
    readonly across: { readonly station: number; readonly turn: number } | null;
  }
}
