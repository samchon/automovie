import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { ISideLevel } from "./ISideLevel";

/** The levels of a torso's side seam from the underarm down. */
export function sideLevels(
  { torso, depth, levels }: Pick<Shirt.IParams, "torso" | "depth" | "levels">,
): readonly ISideLevel[] {
  return levels.map(({ drop }, i) => ({
    id: `level${i}`,
    run: i === 0 ? "side.chest" : `side.level${i}`,
    above: drop - (levels[i - 1]?.drop ?? 0),
    below: (levels[i + 1]?.drop ?? torso - depth) - drop,
  }));
}
