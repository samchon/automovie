import { AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../../animals/AutoMovieArchetypeHorse";
import { HORSE_BANDS } from "../HORSE_BANDS";
import { AutoMovieArchetypeFoal } from "../../../animals/AutoMovieArchetypeFoal";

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
  const girth: number = withers * GIRTH;
  return {
    archetype: AutoMovieArchetypeHorse.PROFILE.archetype,
    names: { saddle: "foal", harness: "foal", both: "foal", pack: "foal" },
    bands: {
      stirrupDrop: HORSE_BANDS.stirrupDrop,
      stirrupWidth: HORSE_BANDS.stirrupWidth,
      tempo: HORSE_BANDS.tempo,
      breechingDrop: HORSE_BANDS.breechingDrop,
    },
    figures: { withersHeight: withers, girth },
    girth: (): number => girth,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      lengths: {
        fore: scale(AutoMovieArchetypeHorse.LENGTHS.fore),
        hind: scale(AutoMovieArchetypeHorse.LENGTHS.hind),
        trunk:
          (AutoMovieArchetypeHorse.LENGTHS.trunk * growth.trunk) /
          growth.withers,
      },
    },
  };
}

/*
 * Heart girth over withers height: the horse producer's default figures' ratio,
 * 2.04 m over 1.72 m.
 */
const GIRTH: number = 2.04 / 1.72;
