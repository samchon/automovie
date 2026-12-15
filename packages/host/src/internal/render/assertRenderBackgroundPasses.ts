/**
 * Refuse guide passes on a transparent render, which draws the beauty layer
 * alone while each guide pass keeps its own black background.
 */
export function assertRenderBackgroundPasses(
  background: "scene" | "transparent",
  passes: readonly string[],
): void {
  if (background === "transparent" && passes.length !== 0)
    throw new Error(
      "Render --background transparent draws the beauty layer alone; guide passes keep their own black background, so --passes does not apply",
    );
}
