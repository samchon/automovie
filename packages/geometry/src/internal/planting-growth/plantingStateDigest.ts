import type { IAutoMoviePlantingState } from "@automovie/interface";

/**
 * Produce a 32-bit FNV-1a diagnostic of selected branch and leaf geometry
 * encoded as little-endian float64 bytes.
 */
export function plantingStateDigest(state: IAutoMoviePlantingState): string {
  const view = new DataView(new ArrayBuffer(8));
  let hash = 0x811c9dc5;
  function fold(value: number): void {
    view.setFloat64(0, value, true);
    for (let byte = 0; byte < 8; ++byte)
      hash = Math.imul(hash ^ view.getUint8(byte), 0x01000193);
  }
  fold(state.stage);
  fold(state.branches.length);
  fold(state.leaves.length);
  for (const branch of state.branches) {
    fold(branch.level);
    fold(branch.start.x);
    fold(branch.start.y);
    fold(branch.start.z);
    fold(branch.end.x);
    fold(branch.end.y);
    fold(branch.end.z);
    fold(branch.radiusStart);
    fold(branch.radiusEnd);
    fold(branch.pruned ? 1 : 0);
  }
  for (const leaf of state.leaves) {
    fold(leaf.translation.x);
    fold(leaf.translation.y);
    fold(leaf.translation.z);
    fold(leaf.rotation.x);
    fold(leaf.rotation.y);
    fold(leaf.rotation.z);
    fold(leaf.rotation.w);
    fold(leaf.scale.x);
    fold(leaf.scale.y);
    fold(leaf.scale.z);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
