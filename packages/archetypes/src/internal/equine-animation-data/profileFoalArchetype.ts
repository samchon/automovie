import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeFoal } from "../../animals/equine/AutoMovieArchetypeFoal";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_LENGTHS } from "../quadruped-anatomy/HORSE_LENGTHS";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { FOAL_GIRTH_RATIO } from "./FOAL_GIRTH_RATIO";
import { HORSE_BANDS } from "./HORSE_BANDS";

/**
 * A foal's profile at a height and growth: the horse's body with its bone
 * fractions scaled by each bone's growth over the height's.
 */
export function profileFoalArchetype(
  withers: number,
  growth: AutoMovieArchetypeFoal.IGrowth,
): AutoMovieArchetypeEquine.IProfile {
  const distal: number = growth.distal / growth.withers;
  function scale(
    bones: readonly [number, number, number, number],
  ): readonly [number, number, number, number] {
    return [bones[0], bones[1], bones[2] * distal, bones[3] * distal];
  }
  const girth: number = withers * FOAL_GIRTH_RATIO;
  return {
    archetype: HORSE_PROFILE.archetype,
    names: { saddle: "foal", harness: "foal", both: "foal", pack: "foal" },
    bands: {
      stirrupDrop: HORSE_BANDS.stirrupDrop,
      stirrupWidth: HORSE_BANDS.stirrupWidth,
      tempo: HORSE_BANDS.tempo,
      breechingDrop: HORSE_BANDS.breechingDrop,
    },
    figures: { withersHeight: withers, girth },
    girth: (): number => girth,
    table: HORSE_PROFILE.table,
    body: {
      ...HORSE_BODY,
      lengths: {
        fore: scale(HORSE_LENGTHS.fore),
        hind: scale(HORSE_LENGTHS.hind),
        trunk: (HORSE_LENGTHS.trunk * growth.trunk) / growth.withers,
      },
    },
  };
}
