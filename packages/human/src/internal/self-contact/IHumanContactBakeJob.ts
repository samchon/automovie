/** One side to which a hinge joint folds, and its two regions. */
export interface IHumanContactBakeJob {
  readonly bone: string;

  /** The region that the hinge turns and the one that it hangs on. */
  readonly pair: readonly [turned: number, other: number];

  /** The bend of the hinge in the rest pose, degrees. There the contact moves nothing. */
  readonly rest: number;

  /** The bends at which the skin folds, from the least to the greatest, degrees. One of them is that of the rest pose. */
  readonly range: readonly [from: number, to: number];
}
