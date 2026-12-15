import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { donkeyEquineEarProfiles } from "../equine-animation-data/donkeyEquineEarProfiles";
import { EQUINE_SEGMENTS_BREEDS } from "../equine-body-placement/EQUINE_SEGMENTS_BREEDS";
import { lengthsEquineSegments as equineSegmentsLengths } from "../equine-body-placement/lengthsEquineSegments";
import { DONKEY_ARCHETYPE } from "./DONKEY_ARCHETYPE";
import { DONKEY_BANDS } from "./DONKEY_BANDS";
import { DONKEY_GIRTH } from "./DONKEY_GIRTH";
import { HORSE_BODY } from "./HORSE_BODY";
import { HORSE_PROFILE } from "./HORSE_PROFILE";

/**
 * The donkey's profile: its girth in the sample's proportion to its height,
 * and the jackstock's bone fractions.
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
  girth: (withers: number): number => withers * DONKEY_GIRTH,
  table: HORSE_PROFILE.table,
  body: {
    ...HORSE_BODY,
    lengths: equineSegmentsLengths(EQUINE_SEGMENTS_BREEDS.mammothJackstock),
    head: {
      ...HORSE_BODY.head,
      ears: donkeyEquineEarProfiles(),
    },
  },
};
