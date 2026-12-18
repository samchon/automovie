import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_LENGTHS } from "../quadruped-anatomy/HORSE_LENGTHS";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { FOAL_GIRTH_RATIO } from "./FOAL_GIRTH_RATIO";
import { HORSE_BANDS } from "./HORSE_BANDS";

/** A mature fraction grown by its growth over the withers' growth. */
const GROWN: IAutoMovieModelLaw<"bone" | "grown" | "withers"> = {
  terms: [{ factor: 1, powers: { bone: 1, grown: 1, withers: -1 } }],
};

/**
 * A foal's profile at a height and growth: the horse's body with its bone
 * fractions scaled by each bone's growth over the height's.
 */
export function profileFoalArchetype(
  withers: number,
  growth: AutoMovieArchetypeFoal.IGrowth,
): AutoMovieArchetypeEquine.IProfile {
  function grow(bone: number, grown: number): number {
    return AutoMovieCoreModelCompiler.derive(GROWN, {
      bone,
      grown,
      withers: growth.withers,
    });
  }
  function scale(
    bones: readonly [number, number, number, number],
  ): readonly [number, number, number, number] {
    return [
      bones[0],
      bones[1],
      grow(bones[2], growth.distal),
      grow(bones[3], growth.distal),
    ];
  }
  return {
    archetype: HORSE_PROFILE.archetype,
    names: { saddle: "foal", harness: "foal", both: "foal", pack: "foal" },
    bands: {
      stirrupDrop: HORSE_BANDS.stirrupDrop,
      stirrupWidth: HORSE_BANDS.stirrupWidth,
      tempo: HORSE_BANDS.tempo,
      breechingDrop: HORSE_BANDS.breechingDrop,
    },
    figures: { withersHeight: withers },
    girth: FOAL_GIRTH_RATIO,
    body: {
      ...HORSE_BODY,
      lengths: {
        fore: scale(HORSE_LENGTHS.fore),
        hind: scale(HORSE_LENGTHS.hind),
        trunk: grow(HORSE_LENGTHS.trunk, growth.trunk),
      },
    },
  };
}
