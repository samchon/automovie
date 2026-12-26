/** One weighted matrix of a sum that a patch solves. */
export interface IPatchTerm {
  /** Each row's nonzero entries by column, both triangles. */
  rows: readonly ReadonlyMap<number, number>[];

  /** Factor of every entry. */
  weight: number;
}
