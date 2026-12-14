import type { IAutoMovieRenderTextureCost } from "@automovie/interface";

/**
 * A source or generating runtime stays named even when its cost is unknown.
 */
export function textureDiagnosticName(
  texture: IAutoMovieRenderTextureCost,
): string | undefined {
  return texture.asset ?? texture.runtimeOwners?.join(", ") ?? texture.variant;
}
