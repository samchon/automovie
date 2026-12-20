import type { AutoMovieAcousticMaterial, AutoMovieModelMaterial } from "@automovie/interface";

/** Only assign the struck classes identified by the acoustic material contract. */
export function acousticClass(material?: AutoMovieModelMaterial): AutoMovieAcousticMaterial | undefined {
  switch (material) {
    case "wood":
    case "glass":
    case "plastic": return material;
    case "teflon": return "plastic";
    case "rubber":
    case "foam":
    case "fabric":
    case "felt":
    case "skin": return "soft";
    case "steel":
    case "iron":
    case "lead":
    case "aluminium": return "metal";
    case "stone":
    case "ceramic":
    case "concrete":
    case "brick": return "stone";
    case undefined:
    case "asphalt":
    case "composite":
    case "food":
    case "hoof":
    case "ice":
    case "leather":
    case "paper":
    case "sole":
    case "wax": return undefined;
  }
}
