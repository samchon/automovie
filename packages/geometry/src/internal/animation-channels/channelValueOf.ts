import type { IChannelField } from "./IChannelField";

/** Decode one resolved track sample in its target representation. */
export function channelValueOf(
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
