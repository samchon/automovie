import type { IChannelTarget } from "./IChannelTarget";
import { channelValueOf } from "./channelValueOf";

/**
 * Give the record with one value set to a sample of its track.
 *
 * Only what holds the value is made anew. The rest of the record is the same objects.
 */
export function writeChannel<Value extends object>(
  record: Value,
  { path, field }: Pick<IChannelTarget, "path" | "field">,
  sample: readonly number[],
): Value {
  return put(record, 0) as Value;

  function put(node: unknown, depth: number): unknown {
    if (depth === path.length) return channelValueOf(field, sample);
    const step: string | number = path[depth]!;
    if (Array.isArray(node))
      return node.map((item: unknown, i: number) => i === step ? put(item, depth + 1) : item);
    const own = node as Readonly<Record<string, unknown>>;
    return { ...own, [step]: put(own[step], depth + 1) };
  }
}
