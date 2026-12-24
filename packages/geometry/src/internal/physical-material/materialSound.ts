import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
} from "@automovie/interface";

import { physicalMaterial } from "./physicalMaterial";

/** What a finish sounds as when struck, when its material is known to. */
export function materialSound(
  material?: AutoMovieModelMaterial,
): AutoMovieAcousticMaterial | undefined {
  return material === undefined
    ? undefined
    : physicalMaterial(material).acoustic;
}
