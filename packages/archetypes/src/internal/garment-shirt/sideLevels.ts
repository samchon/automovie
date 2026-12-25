import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { ISideLevel } from "./ISideLevel";
import { hemBandDepth } from "./hemBandDepth";

/** The levels of a torso's side seam from the underarm down to the hem or hem band. */
export function sideLevels(
  params: Pick<Shirt.IParams, "torso" | "depth" | "levels" | "band" | "hemBand" | "hemFabric">,
): readonly ISideLevel[] {
  const { torso, depth, levels } = params;
  const bottom: number = hemBandDepth(params);
  return levels.map(({ drop }, i) => ({
    id: `level${i}`,
    run: i === 0 ? "side.chest" : `side.level${i}`,
    above: drop - (levels[i - 1]?.drop ?? 0),
    below: (levels[i + 1]?.drop ?? torso - depth - bottom) - drop,
  }));
}
