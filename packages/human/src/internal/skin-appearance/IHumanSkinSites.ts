/** Kinds of skin that decide where a mark or a pore may lie, one weight in `[0, 1]` per prepared vertex. */
export interface IHumanSkinSites {
  /** Skin that may hold a mark. */
  readonly bare: Float32Array;

  /** Bare face share, which carries the fine relief. */
  readonly face: Float32Array;
}
