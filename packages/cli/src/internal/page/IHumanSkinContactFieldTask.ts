/** One region's pure HRBF field-fitting task dispatched by the CLI host. */
export interface IHumanSkinContactFieldTask {
  readonly region: number;
  readonly vertices: Int32Array;
  readonly segment: readonly number[] | null;
  readonly joined: readonly [boolean, boolean];
  readonly samples: number;
}
