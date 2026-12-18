/** A stop with its measured height. */
export interface ILiftStop {
  /** Its id. */
  readonly id: string;

  /** Its floor along the lift's `+Y`, metres. */
  readonly height: number;
}
