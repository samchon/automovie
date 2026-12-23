import type {
  AutoMovieTextureBinding,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { surfaceFeedWidth as surfaceFeedWidthInternal } from "../internal/render-texture/surfaceFeedWidth";
import {
  normalizeTextureBinding,
} from "../internal/texture-binding/normalizeTextureBinding";
import {
  readTextureBindingAsset,
} from "../internal/texture-binding/readTextureBindingAsset";

/** Public operations for Auto Movie Engine Render Texture. */
export namespace AutoMovieGeometryRenderTexture {
  /**
   * Read the asset id a texture binding names. A bare id is itself the asset; a
   * structured reference names it in `asset`. Both forms of one asset return
   * the same id, and no slot default is needed to read it.
   */
  export function bindingAsset(binding: AutoMovieTextureBinding): string {
    return readTextureBindingAsset(binding);
  }

  /**
   * Normalize a texture binding to its canonical reference for the slot it
   * fills. A bare asset id becomes UV set 0 in the slot's `colorSpace` with no
   * transform or sampler; a structured reference is returned unchanged, the
   * same object, even when its declared color space differs from the slot's.
   * Call it once where the slot is known and pass the reference onward.
   */
  export function normalizeBinding(
    binding: AutoMovieTextureBinding,
    colorSpace: IAutoMovieTextureReference["colorSpace"],
  ): IAutoMovieTextureReference {
    return normalizeTextureBinding(binding, colorSpace);
  }

  /**
   * Width in pixels of a feed layer's render target: as wide as the layer's box
   * is on the face, at the box's metric aspect, for its `pixels` height.
   *
   * The box spans `width × faceWidth` by `height × faceDepth` metres, so the
   * target is `max(1, round(pixels × width × faceWidth / (height ×
   * faceDepth)))` pixels wide; the rounding keeps a whole pixel count and the
   * floor of one keeps a sliver of a box drawable. `render` allocates the
   * target at this width and the render inventory counts it, so both read one
   * rule.
   *
   * @param layer The feed layer, its box in face fractions and its height in
   *   pixels.
   * @param faceWidth The surface's width along its frame's `+X`, metres.
   * @param faceDepth The surface's depth along its frame's `Z`, metres.
   * @returns The target's width, a positive integer.
   */
  export function autoMovieSurfaceFeedWidth(
    layer: Pick<
      IAutoMovieSurfaceGraphicLayerFeed,
      "pixels" | "width" | "height"
    >,
    faceWidth: number,
    faceDepth: number,
  ): number {
    return surfaceFeedWidthInternal(layer, faceWidth, faceDepth);
  }
}
