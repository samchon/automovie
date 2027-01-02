import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/** What the figures of each level of a torso are named after the side, from the underarm down to the hem. */
export function sideLevels(
  { levels }: Pick<AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>, "levels">,
): readonly string[] {
  return [...levels.map((_, i) => `level${i}`), "hem"];
}
