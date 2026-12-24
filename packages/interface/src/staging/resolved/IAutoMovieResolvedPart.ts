/**
 * What is solved together at one moment.
 *
 * Every wish that reads one of its unknowns belongs to it. A part takes what
 * earlier parts have found and never changes it.
 */
export interface IAutoMovieResolvedPart {
  /** Numbers of the active statements that it answers. */
  readonly statements: Int32Array;

  /** Its unknowns. */
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

  /** Numbers of the parts whose results it takes. All are smaller than its own. */
  readonly after: Int32Array;
}
export namespace IAutoMovieResolvedPart {
  /** The unknowns of one body. */
  export interface IUnknown {
    /** Number of the body. */
    readonly body: number;

    /**
     * Whether the place of its root is unknown. When it is not, the root stands
     * where an earlier part, its curve or the movement of its mass has put it.
     */
    readonly root: boolean;

    /** Numbers of its unknown coordinates. */
    readonly coordinates: Int32Array;
  }
}
