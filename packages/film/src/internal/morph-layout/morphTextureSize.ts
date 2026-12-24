import { DEFAULT_MORPH_LIMITS } from "./DEFAULT_MORPH_LIMITS";
import type { IMorphLimits } from "./IMorphLimits";

/**
 * Width, height and layers of the texture array that holds a list of entries,
 * row by row and layer after layer.
 *
 * A width near the square root keeps the unused end of the last row small. A
 * list that outgrows one layer goes on to the next. An empty list takes one
 * texel. A list that no array of the device can hold is refused.
 */
export function morphTextureSize(
  entries: number,
  { textureSize, layers }: IMorphLimits = DEFAULT_MORPH_LIMITS,
): readonly [width: number, height: number, layers: number] {
  const count: number = Math.max(1, entries);
  const depth: number = Math.ceil(count / (textureSize * textureSize));
  if (depth > layers)
    throw new RangeError(`${count} morph entries exceed ${layers} layers of ${textureSize} by ${textureSize} texels.`);
  const width: number = Math.min(textureSize, Math.ceil(Math.sqrt(count)));
  return [width, Math.ceil(count / (width * depth)), depth];
}
