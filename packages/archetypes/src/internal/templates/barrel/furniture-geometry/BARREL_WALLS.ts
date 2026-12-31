import type { AutoMovieArchetypeBarrel } from "../../../../templates/furniture/AutoMovieArchetypeBarrel";

/**
 * Thickness of a barrel's wall and two heads where the author states none,
 * metres. The keg's is in the name of KegLand's drawing KL09485, 1.8 mm; the
 * drum's is an estimate.
 */
export const BARREL_WALLS: Readonly<Record<AutoMovieArchetypeBarrel.Kind, number>> = {
  steelDrum: 0.001,
  keg: 0.0018,
};
