import type { ILoftComposition } from "./ILoftComposition";

/** Smallest cube of the octree at its place, in units of the finest size. */
export interface ILoftCell {
  readonly corner: readonly [number, number, number];
  readonly size: number;
  /** Octree level `log2(size)`, retained to avoid repeated halving scans. */
  readonly octave?: number;
  /** What is left of the composition around the cell. */
  readonly near: ILoftComposition;
}
