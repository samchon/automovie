/** A value that depends on others in a straight way: `base` and each of them times its slope. */
export interface ILeadPlane {
  readonly base: number;

  /** One for each of the others, in their order. */
  readonly slopes: readonly number[];
}
