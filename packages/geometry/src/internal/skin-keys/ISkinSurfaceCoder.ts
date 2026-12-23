import type { ISkinSurface } from "./ISkinSurface";

/** Writes the solved surfaces of one skin to bytes, and reads them. */
export interface ISkinSurfaceCoder {
  /** Write a surface, without what its shading reads. */
  readonly encode: (surface: ISkinSurface) => Uint8Array<ArrayBuffer>;

  /** Read a surface that `encode` wrote for the same skin. */
  readonly decode: (bytes: Uint8Array) => ISkinSurface;
}
