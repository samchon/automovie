/** One hinge joint's contact-bake domain and its two regions. */
export interface IHumanContactBakeJob {
  readonly bone: string;

  /** The region that the hinge turns and the one that it hangs on. */
  readonly pair: readonly [turned: number, other: number];

  /** The bends at which the skin folds, from the least to the greatest, degrees. One of them is 0 where the joint folds to one side. */
  readonly range: readonly [from: number, to: number];
}
