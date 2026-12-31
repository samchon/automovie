import type { IStore } from "./IStore";

/** Reserve a detached allocation before copying. Keep only the release, never a reference to the copy. */
export function reserveCopy(store: IStore, bytes: number): (buffer?: ArrayBufferLike) => void {
  const trial = store.activeTrial!;
  trial.checkpoint?.("reserving a copy", bytes);
  trial.debit("traversed", bytes);
  trial.debit("operations", bytes);
  trial.checkpoint?.("reserving a copy", bytes);
  const release = trial.reserve(bytes);
  store.trialCopies ??= { buffers: new WeakMap(), pending: new Set() };
  const copies = store.trialCopies;
  copies.pending.add(release);
  return (buffer) => {
    if (buffer) copies.buffers.set(buffer, release);
    else {
      copies.pending.delete(release);
      release();
    }
  };
}
