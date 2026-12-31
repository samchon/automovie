import type { IStore } from "./IStore";
import { copiedBuffers } from "./copiedBuffers";
import { reserveCopy } from "./reserveCopy";

/** A structured clone copies each complete backing buffer once, even through overlapping views. */
export function cloneProjection(store: IStore, item: object): object {
  const buffers = copiedBuffers(item, store.activeTrial!);
  if (!buffers.length) return structuredClone(item);
  const adopt = buffers.map((buffer) => reserveCopy(store, buffer.byteLength));
  // Naming the buffers in the same clone preserves aliases and identifies the
  // new owners without walking the result or retaining the original objects.
  let copy: { item: object; buffers: ArrayBuffer[] } | undefined;
  try {
    copy = structuredClone({ item, buffers });
    return copy.item;
  } finally {
    for (const [index, transfer] of adopt.entries()) transfer(copy?.buffers[index]);
  }
}
