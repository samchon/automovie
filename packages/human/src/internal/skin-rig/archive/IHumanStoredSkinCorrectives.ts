import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * One skin's binding to the corrective network, without the network and its
 * template, which the package holds.
 */
export interface IHumanStoredSkinCorrectives extends Pick<
  IAutoMovieMeshSkinCorrectives,
  "joints" | "swings" | "turns" | "scales" | "carriers" | "folds"
> {
  /** One bit per skin vertex, lowest first, set where the network moves it. */
  movedBits: Uint8Array;

  /**
   * How many template vertices each moved vertex follows, then each row that
   * serves reflections alone.
   */
  followedLengths: Uint8Array;

  /** Those template vertices, row after row. */
  followedVertices: Uint16Array;

  /** Their shares in 65,535ths. */
  followedShares: Uint16Array;

  /** The row of each moved vertex's reflection, on a skin that has them. */
  reflectedRows?: Uint32Array;
}
