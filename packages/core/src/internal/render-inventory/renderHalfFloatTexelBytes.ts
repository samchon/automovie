import { readTextureFormatBytes } from "./readTextureFormatBytes";

/** Bytes in one RGBA16F texel in the Render inventory. */
export const renderHalfFloatTexelBytes: number = readTextureFormatBytes(
  "rgba16f",
)!;
