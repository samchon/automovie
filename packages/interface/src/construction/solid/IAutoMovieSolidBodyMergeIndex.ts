/** A face already in the body, merged again at its other end. */
export interface IAutoMovieSolidBodyMergeIndex {
  /** Discriminator of an existing face. */
  type: "index";

  /** Zero-based index of an existing body face. */
  index: number;
}
