/** What the numbers of one reading of a staging are in another one. */
export interface IReadingNumbers {
  /** The number of each body there, -1 for one that is not in it. */
  readonly bodies: Int32Array;

  /** The number of each statement there, -1 for one that is not in it. */
  readonly statements: Int32Array;
}
