import type { IAutoMovieFluidState } from "@automovie/interface";

/**
 * A 32-bit FNV-1a digest, as eight lowercase hex digits, of the little-endian
 * binary64 bytes of step, depths, x and z face velocities, then the volume,
 * source, drain and outflow ledgers.
 */
export function fluidStateDigest(state: IAutoMovieFluidState): string {
  const view: DataView = new DataView(new ArrayBuffer(8));
  let hash: number = 0x811c9dc5;
  /*
   * Serialize one Number into the reused eight-byte view and fold its bytes in
   * order into the call-local unsigned hash; constant work retains no per-value
   * history.
   */
  function absorb(value: number): void {
    view.setFloat64(0, value, true);
    for (let byte: number = 0; byte < 8; ++byte) {
      hash = (hash ^ view.getUint8(byte)) >>> 0;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  absorb(state.step);
  for (const value of state.depth) absorb(value);
  for (const value of state.velocityX) absorb(value);
  for (const value of state.velocityZ) absorb(value);
  absorb(state.volume);
  absorb(state.sourceVolume);
  absorb(state.drainVolume);
  absorb(state.outflowVolume);
  return hash.toString(16).padStart(8, "0");
}
