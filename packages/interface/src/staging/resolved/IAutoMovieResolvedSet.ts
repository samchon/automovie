/** A group of solids whose names were found. */
export interface IAutoMovieResolvedSet {
  /** The solids of each body. */
  readonly parts: readonly IAutoMovieResolvedSet.IPart[];

  /** Whether everything that relations let these bodies carry belongs to it. */
  readonly carried: boolean;
}
export namespace IAutoMovieResolvedSet {
  /** The solids of one body. */
  export interface IPart {
    /** Number of the body. */
    readonly body: number;

    /** Numbers of its links whose solids count. */
    readonly links: Int32Array;

    /** Numbers of single solids beside them, in the order of the rig. */
    readonly solids: Int32Array;
  }
}
