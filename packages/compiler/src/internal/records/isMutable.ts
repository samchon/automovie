/** Whether plain data of this kind can still change after `Object.freeze`: a view, a buffer or a map. */
export function isMutable(item: object): boolean {
  return ArrayBuffer.isView(item) ||
    item instanceof ArrayBuffer ||
    item instanceof Map;
}
