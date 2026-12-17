/** Worst faces of a placed sewn mesh against its flat charts. */
export interface IGarmentStrain {
  /** Largest principal stretch σ₁, current length per material metre. */
  readonly principal: IGarmentStrain.IPeak;
  /** Smallest principal stretch σ₂ = J/σ₁. */
  readonly minimum: IGarmentStrain.IPeak;
  /** Largest absolute angular shear between warp and weft, in radians. */
  readonly shear: IGarmentStrain.IPeak;
}
export namespace IGarmentStrain {
  export interface IPeak {
    /** Triangle ordinal in the topology. */
    readonly face: number;
    readonly value: number;
  }
}
