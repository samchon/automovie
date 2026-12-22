import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * One skin's binding to the corrective network, without the network and its
 * template, which the package holds. Each moved vertex lies on a triangle of
 * that template.
 */
export interface IHumanStoredSkinCorrectives extends Pick<
  IAutoMovieMeshSkinCorrectives,
  "joints" | "swings" | "turns"
> {
  /** One bit per skin vertex, lowest first, set where the network moves it. */
  movedBits: Uint8Array;

  /** The template triangle of each moved vertex. */
  triangles: Uint16Array;

  /** All three corner shares in 65,535ths, including the transfer confidence. */
  cornerShares: Uint16Array;

  /** The template triangle of each moved vertex's reflection, on a skin that has them. */
  reflectedTriangles?: Uint16Array;

  /** The shares there, as `cornerShares`. */
  reflectedShares?: Uint16Array;
}
