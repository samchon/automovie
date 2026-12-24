import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/** A stated level on the side seam. */
export interface ISideLevel {
  /** What its figures are named after the side, as `level0`. */
  readonly id: string;
  /** The run of the side seam that goes up from it. */
  readonly run: string;
  /** Height between it and the level above it, or the underarm. */
  readonly above: number;
  /** Height between it and the level below it, or the hem. */
  readonly below: number;
}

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
