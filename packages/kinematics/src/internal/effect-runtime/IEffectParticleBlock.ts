/** Spawn and transport columns for a contiguous run of particle indices. */
export interface IEffectParticleBlock {
  readonly first: number;
  readonly flags: Uint8Array;
  readonly spawns: Float64Array;
  readonly lifetimes: Float64Array;
  readonly posX: Float64Array;
  readonly posY: Float64Array;
  readonly posZ: Float64Array;
  readonly velX: Float64Array;
  readonly velY: Float64Array;
  readonly velZ: Float64Array;
  readonly landings: Float64Array;
}
