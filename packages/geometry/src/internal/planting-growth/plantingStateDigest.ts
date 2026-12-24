import type { IAutoMoviePlantingState } from "@automovie/interface";

/**
 * Produce a 32-bit FNV-1a diagnostic of selected branch and organ geometry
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
  fold(state.organs.length);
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
  for (const { places } of state.organs) {
    fold(places.length);
    for (const { translation, rotation, scale } of places) {
      fold(translation.x);
      fold(translation.y);
      fold(translation.z);
      fold(rotation.x);
      fold(rotation.y);
      fold(rotation.z);
      fold(rotation.w);
      fold(scale.x);
      fold(scale.y);
      fold(scale.z);
    }
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
