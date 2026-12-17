/** Where marks may lie on one rest skin, one weight in `[0, 1]` per prepared vertex. */
export interface IHumanSkinSites {
  /** Freckle density relative to the most freckled skin. */
  readonly freckle: Float32Array;

  /** Mole eligibility. */
  readonly mole: Float32Array;

  /** Inflamed spot density relative to the face. */
  readonly acne: Float32Array;

  /** Vermilion share. */
  readonly lip: Float32Array;

  /** Bare face share, which carries the fine relief. */
  readonly face: Float32Array;
}
