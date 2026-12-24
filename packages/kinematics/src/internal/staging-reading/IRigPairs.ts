/** The images of the parts that a symmetry lists, by id in each namespace. */
export interface IRigPairs {
  /** Links, sites and loose parts. */
  readonly frame: ReadonlyMap<string, string>;

  /** Joints, shares and channels. */
  readonly coordinate: ReadonlyMap<string, string>;

  /** Ends. */
  readonly end: ReadonlyMap<string, string>;
}
