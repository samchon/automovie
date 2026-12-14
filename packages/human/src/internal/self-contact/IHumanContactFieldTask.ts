/** One region's pure HRBF field-fitting task for self-contact preparation. */
export interface IHumanContactFieldTask {
  readonly region: number;
  readonly vertices: Int32Array;
  readonly segment: readonly number[] | null;
  readonly joined: readonly [boolean, boolean];
  readonly samples: number;
}
