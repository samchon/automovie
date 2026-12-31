import type { IStore } from "./IStore";

/** A single structured clone copies one buffer for all its views. */
export function copiedBuffers(
  item: object,
  trial: NonNullable<IStore["activeTrial"]>,
): ArrayBuffer[] {
  // Set iteration reaches each newly added object once, even when many
  // siblings refer to it before its first visit.
  const seen = new Set<object>([item]);
  const buffers: ArrayBuffer[] = [];
  function visit(child: unknown): void {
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
      for (const key of Object.keys(value)) visit((value as Readonly<Record<string, unknown>>)[key]);
    }
  }
  return buffers;
}
