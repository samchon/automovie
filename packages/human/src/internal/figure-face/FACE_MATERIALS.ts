import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMaterial } from "@automovie/interface";

/**
 * The paints of the drawn face.
 *
 * Ink and white look alike under every light, as print does: they send out their colour and
 * reflect nothing. The nose is a solid in the light of the scene.
 *
 * Own: the colours in which the face of the polygon man has always been drawn.
 */
export const FACE_MATERIALS: Readonly<Record<"ink" | "white" | "nose", IAutoMovieMaterial>> = {
  ink: print("face.ink", "#15202A"),
  white: print("face.white", "#FFFBF0"),
  nose: {
    id: "face.nose", name: "face.nose", baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#D99A63"),
    metallic: 0, roughness: 0.9, emissive: null, opacity: 1, baseColorTexture: null,
  },
};

function print(id: string, swatch: string): IAutoMovieMaterial {
  return {
    id, name: id, baseColor: { r: 0, g: 0, b: 0, a: 1, hex: null }, metallic: 0, roughness: 1, specularIntensity: 0,
    emissive: AutoMovieGeometryMath.srgbHexToLinearColor(swatch), opacity: 1, baseColorTexture: null,
  };
}
