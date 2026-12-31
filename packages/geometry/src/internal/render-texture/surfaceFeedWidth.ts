import type { IAutoMovieSurfaceGraphicLayerFeed } from "@automovie/interface";

/**
 * The width in pixels that gives a feed layer square texels on its face.
 *
 * A layer states its height in pixels and its size as shares of the face. The nearest
 * whole width is taken, and at least one pixel, so that a sliver is still drawn.
 */
export function surfaceFeedWidth(
  layer: Pick<
    IAutoMovieSurfaceGraphicLayerFeed,
    "pixels" | "width" | "height"
  >,
  faceWidth: number,
  faceDepth: number,
): number {
  return Math.max(
    1,
    Math.round(
      (layer.pixels * layer.width * faceWidth) / (layer.height * faceDepth),
    ),
  );
}
