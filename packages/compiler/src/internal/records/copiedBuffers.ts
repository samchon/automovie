import type { IStore } from "./IStore";

/**
 * List the buffers that one structured clone copies, each once for all of its views.
 *
 * @param count Told how many visible slots the clone writes.
 * @param onAccessor Told of each accessor, which is then left alone. Its own content stays
 *   uncounted. Absent, accessors are read like any other member.
 */
export function copiedBuffers(
  item: object,
  trial: NonNullable<IStore["activeTrial"]>,
  count?: (slots: number) => void,
  onAccessor?: () => void,
): ArrayBuffer[] {
  // Set iteration reaches each newly added object once, even when many
  // siblings refer to it before its first visit.
  const seen = new Set<object>([item]);
  const buffers: ArrayBuffer[] = [];
  let slots = 0;
  function visit(child: unknown): void {
    ++slots;
    trial.debit("operations");
    trial.debit("traversed", 8);
    if (child !== null && typeof child === "object") seen.add(child);
  }
  for (const value of seen) {
    trial.debit("dependencies");
    if (ArrayBuffer.isView(value)) visit(value.buffer);
    else if (value instanceof ArrayBuffer) buffers.push(value);
    else if (value instanceof Map) {
      for (const [key, entry] of value) {
        visit(key);
        visit(entry);
      }
    } else {
      for (const key of Object.keys(value)) {
        const own = onAccessor && Object.getOwnPropertyDescriptor(value, key);
        if (own && !("value" in own)) {
          onAccessor!();
          visit(undefined);
        } else visit(own ? own.value : (value as Readonly<Record<string, unknown>>)[key]);
      }
    }
  }
  count?.(slots);
  return buffers;
}
