import type { IChannelTarget } from "./IChannelTarget";
import { channelValueOf } from "./channelValueOf";

/**
 * Write the resolved channels of one sample in declaration order.
 *
 * Each call returns the current draft. A later write may change that same
 * draft, so publish it only after the last channel and use a fresh writer
 * for another sample. Untouched paths still refer to the original record.
 */
export function prepareChannelWriter<Value extends object>(
  record: Value,
): (
  target: Pick<IChannelTarget, "path" | "field">,
  sample: readonly number[],
) => Value {
  const owned = new Set<object>();
  let draft: Value = record;
  return ({ path, field }, sample) => {
    function write(node: object, depth: number): unknown {
      if (depth === path.length) return channelValueOf(field, sample);
      const step = path[depth]!;
      if (Array.isArray(node)) {
        const list: unknown[] = owned.has(node) ? node : node.slice();
        owned.add(list);
        if (typeof step === "number" && step >= 0 && step < list.length && step in list)
          list[step] = write(list[step] as object, depth + 1);
        return list;
      }
      const fields = (owned.has(node) ? node : { ...node }) as Record<string, unknown>;
      owned.add(fields);
      const value = write(fields[step] as object, depth + 1);
      if (step === "__proto__")
        Object.defineProperty(fields, step, { value, enumerable: true, configurable: true, writable: true });
      else fields[step] = value;
      return fields;
    }
    draft = write(draft, 0) as Value;
    return draft;
  };
}
