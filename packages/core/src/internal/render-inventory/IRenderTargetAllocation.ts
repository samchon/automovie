/** Texture allocations a render stage holds and their bytes. */
export interface IRenderTargetAllocation {
  /**
   * Texture allocations the stage holds.
   */
  targets: number;

  /**
   * Bytes those allocations hold.
   */
  bytes: number;
}
