/** The measured friction of one pair of materials. */
export interface IAutoMovieModelFriction {
  /** Static coefficient, or the range its source measured. */
  readonly static: number | readonly [minimum: number, maximum: number];

  /** Kinetic coefficient or range; `null` when no source measured it. */
  readonly kinetic:
    | number
    | readonly [minimum: number, maximum: number]
    | null;

  /** The publication and the conditions it measured. */
  readonly source: string;
}
