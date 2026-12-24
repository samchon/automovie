import type { IChannelField } from "./IChannelField";
import type { IChannelTarget } from "./IChannelTarget";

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
    if (depth === path.length) return valueOf(field, sample);
    const step: string | number = path[depth]!;
    if (Array.isArray(node))
      return node.map((item: unknown, i: number) => i === step ? put(item, depth + 1) : item);
    const own = node as Readonly<Record<string, unknown>>;
    return { ...own, [step]: put(own[step], depth + 1) };
  }
}

function valueOf(
  { value }: IChannelField.IValue,
  sample: readonly number[],
): unknown {
  const [x, y, z, w] = sample;
  switch (value) {
    case "number":
      return x;
    case "flag":
      return x !== 0;
    case "vector":
      return { x, y, z };
    case "rotation":
      return { x, y, z, w };
    // The label names the color at rest, so a color that moves has none.
    case "color":
      return { r: x, g: y, b: z, a: null, hex: null };
  }
}
