/** What the names of a repeated part's first and last copies end in. */
export interface IModelCopyEnds {
  /** The copy at the start of the course. */
  readonly first: string;

  /** The copy at its end. */
  readonly last: string;

  /** Every copy, in the order of the course. */
  readonly all: readonly string[];
}
