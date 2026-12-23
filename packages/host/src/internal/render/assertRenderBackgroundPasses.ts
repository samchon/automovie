import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

/**
 * Refuse guide passes on a transparent delivery, which draws the beauty layer
 * alone while each guide pass keeps its own black background.
 */
export function assertRenderBackgroundPasses(
  { name, background }: AutoMovieHostRender.IDeliveryProfile,
  passes: readonly string[],
): void {
  if (background === "transparent" && passes.length !== 0)
    throw new Error(
      `The ${name} delivery draws the beauty layer alone over a transparent background; guide passes keep their own black background, so --passes does not apply`,
    );
}
