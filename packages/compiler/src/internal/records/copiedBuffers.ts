import type { IStore } from "./IStore";
import { collectionKind } from "./inputs/collectionKind";
import { readView } from "./inputs/readView";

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
    if (!trial.debit("operations") || !trial.debit("traversed", 8))
      trial.checkpoint?.("measuring a copy");
    if (child !== null && typeof child === "object") seen.add(child);
  }
  for (const value of seen) {
    if (!trial.debit("dependencies")) trial.checkpoint?.("measuring a copy");
    const kind = Array.isArray(value) || ArrayBuffer.isView(value) ? null : collectionKind(value, undefined, true);
    if (ArrayBuffer.isView(value)) visit(readView(value).buffer);
    else if (kind === "buffer") buffers.push(value as ArrayBuffer);
    else if (kind === "shared") continue;
    else if (kind === "set") {
      for (const member of Set.prototype.values.call(value)) visit(member);
    } else if (kind === "map") {
      for (const [key, entry] of Map.prototype.entries.call(value)) {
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
