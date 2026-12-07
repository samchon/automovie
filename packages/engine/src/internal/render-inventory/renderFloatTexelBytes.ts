import { readTextureFormatBytes } from "./readTextureFormatBytes";

/**
 * Bytes of one RGBA 32-bit float texel.
 */
export const renderFloatTexelBytes: number = readTextureFormatBytes("rgba32f")!;
