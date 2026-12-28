/** Solids that are tested as one group. */
export interface IAutoMovieBodySet {
  /** Bodies of the group. An empty list means every other body. One that is named again counts once. */
  readonly bodies: readonly string[];

  /**
   * Links or solids of these bodies that count, with their body. Absent, all
   * solids of the bodies count. One that is named again counts once.
   */
  readonly only?: readonly IAutoMovieBodySet.IPart[];

  /**
   * Whether everything that relations let these bodies carry belongs to the
   * group. Absent, it does.
   */
  readonly carried?: boolean;
}
export namespace IAutoMovieBodySet {
  /** One link or solid of a body. */
  export interface IPart {
    /** Body of the staging. */
    readonly body: string;

    /** Link or solid of its rig. */
    readonly part: string;
  }
}
