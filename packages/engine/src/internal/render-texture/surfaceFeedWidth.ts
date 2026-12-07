import type { IAutoMovieSurfaceGraphicLayerFeed } from "@automovie/interface";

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
