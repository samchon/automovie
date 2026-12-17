/** One plane walkable piece of a passage, in the frame of its foot. */
export interface IPassageLeg {
  /** Its name, `deck` or `step-<n>`. */
  readonly name: string;

  /** Where it starts along `+Z`, metres. */
  readonly from: number;

  /** Where it ends. */
  readonly to: number;

  /** Height of its top where it starts, metres. */
  readonly fromHeight: number;

  /** Height of its top where it ends. */
  readonly toHeight: number;

  /** Height of its underside where it starts. */
  readonly fromBottom: number;

  /** Height of its underside where it ends. */
  readonly toBottom: number;
}
