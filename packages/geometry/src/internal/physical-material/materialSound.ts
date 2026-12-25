import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
} from "@automovie/interface";

import { materialRecord } from "./materialRecord";

/** What a finish sounds as when struck, when its material is known to. */
export function materialSound(
  material?: AutoMovieModelMaterial,
): AutoMovieAcousticMaterial | undefined {
  return material === undefined
    ? undefined
    : materialRecord(material).acoustic;
}
