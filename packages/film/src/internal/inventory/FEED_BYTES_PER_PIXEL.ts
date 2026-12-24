import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";

import { renderDepthTexelBytes } from "./renderDepthTexelBytes";

const readTextureFormatBytes = AutoMovieGeometryRenderInventoryOperations.readTextureFormatBytes;

/**
 * Bytes one feed render-target pixel holds: four for its RGBA8 colour texture
 * and four for the 24-bit depth renderbuffer three.js gives a
 * `WebGLRenderTarget` by default, stored in a 32-bit word.
 */
export const FEED_BYTES_PER_PIXEL: number =
  readTextureFormatBytes("rgba8")! + renderDepthTexelBytes;
