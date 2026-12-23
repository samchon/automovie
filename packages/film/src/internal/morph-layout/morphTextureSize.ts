import type { IMorphLimits } from "./IMorphLimits";

/**
 * Width and height of the texture that holds a list of entries row by row.
 *
 * A width near the square root keeps the unused end of the last row small. An
 * empty list takes one texel. A list that no texture of the device can hold is
 * refused.
 */
export function morphTextureSize(entries: number, limits: IMorphLimits): readonly [number, number] {
  const count: number = Math.max(1, entries);
  const width: number = Math.min(limits.textureSize, Math.ceil(Math.sqrt(count)));
  const height: number = Math.ceil(count / width);
  // @todo The vertex shader of the renderer reads one texture per list. Once it
  // reads an array of textures, a longer list goes on to further layers here.
  if (height > limits.textureSize)
    throw new RangeError(`${count} morph entries exceed one texture of ${limits.textureSize} by ${limits.textureSize} texels.`);
  return [width, height];
}
