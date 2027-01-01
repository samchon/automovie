import type { IStore } from "./IStore";
import { copiedBuffers } from "./copiedBuffers";
import { bufferByteLength } from "./inputs/bufferByteLength";
import { reserveCopy } from "./reserveCopy";

/** A structured clone copies each complete backing buffer once, even through overlapping views. */
export function cloneProjection(store: IStore, item: object): object {
  const trial = store.activeTrial!;
  let slots = 0;
  const buffers = copiedBuffers(item, trial, (count) => {
    slots = count;
  });
  // Visible output slots and the two lists pairing source and cloned
  // backings are live together until the caller receives the projection.
  if (trial.checkpoint) {
    const total: number = 8 * (slots + 2 * buffers.length) +
      buffers.reduce((sum, buffer) => sum + bufferByteLength(buffer, "ordinary")!, 0);
    trial.checkpoint("copying a projection", total);
  }
  const release = trial.reserve(8 * (slots + 2 * buffers.length));
  // Naming the buffers in the same clone preserves aliases and identifies the
  // new owners without walking the result or retaining the original objects.
  try {
    if (!buffers.length) return structuredClone(item);
    let copy: { item: object; buffers: ArrayBuffer[] } | undefined;
    const adopt: ((buffer?: ArrayBufferLike) => void)[] = [];
    try {
      for (const buffer of buffers) adopt.push(reserveCopy(store, bufferByteLength(buffer, "ordinary")!));
      copy = structuredClone({ item, buffers });
      return copy.item;
    } finally {
      for (const [index, transfer] of adopt.entries()) transfer(copy?.buffers[index]);
    }
  } finally {
    release();
  }
}
