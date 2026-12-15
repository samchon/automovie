/**
 * Precomputed palette-indexed lookup tables for zero-allocation skin weight
 * reflection, tie-breaking and packing.
 */
export interface IHumanSkinSlotTables {
  /** Reflected palette slot for each slot (`s` itself for axial joints or unmapped names). */
  mirrorSlot: Int32Array;
  /** Strict rank of each slot's joint name matching `String.prototype.localeCompare`. */
  nameRank: Int32Array;
  /** Palette slot of the fallback joint (defaults to `"hips"` when present, else `0`). */
  fallbackSlot: number;
}
