import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { donkeyEquineEarProfiles } from "../equine-animation-data/donkeyEquineEarProfiles";
import { EQUINE_INDICES } from "../equine-body-placement/EQUINE_INDICES";
import { lengthsEquineIndices } from "../equine-body-placement/lengthsEquineIndices";
import { DONKEY_ARCHETYPE } from "./DONKEY_ARCHETYPE";
import { DONKEY_BANDS } from "./DONKEY_BANDS";
import { DONKEY_GIRTH } from "./DONKEY_GIRTH";
import { EQUINE_BONE_BANDS } from "./EQUINE_BONE_BANDS";
import { HORSE_BODY } from "./HORSE_BODY";

/**
 * The donkey's profile: its girth in the sample's proportion to its height,
 * and the donkeys' bone fractions (`EQUINE_INDICES`).
 */
export const DONKEY_PROFILE: AutoMovieArchetypeEquine.IProfile = {
  archetype: DONKEY_ARCHETYPE,
  names: {
    saddle: "saddle donkey",
    harness: "driving donkey",
    both: "postilion donkey",
    pack: "pack donkey",
  },
  bands: DONKEY_BANDS,
  bones: EQUINE_BONE_BANDS,
  girth: DONKEY_GIRTH,
  body: {
    ...HORSE_BODY,
    lengths: lengthsEquineIndices(EQUINE_INDICES.donkey),
    head: {
      ...HORSE_BODY.head,
      ears: donkeyEquineEarProfiles(),
    },
  },
};
