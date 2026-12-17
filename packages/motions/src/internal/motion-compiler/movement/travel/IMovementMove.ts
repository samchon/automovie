/** One joint's prepared values over its share of a movement. */
export interface IMovementMove {
  /** The moved link. */
  readonly link: string;

  /** Where the movement declares it. */
  readonly path: string;

  /** The film second it begins; minus infinity for one that always ran. */
  readonly start: number;

  /** The film second it settles; infinity for one that never does. */
  readonly end: number;

  /** The second after which it rests or repeats, where its range is checked. */
  readonly settled: number;

  /**
   * The values it passes through, in the joint's unit. Null when its own service
   * has admitted the joint or the joint turns without bound.
   */
  readonly range: {
    /** The least value. */
    readonly minimum: number;

    /** The greatest value. */
    readonly maximum: number;
  } | null;

  /** The joint's value at a film second. */
  readonly at: (t: number) => number;
}
