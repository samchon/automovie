import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { HORSE_BODY } from "./HORSE_BODY";
import { HORSE_JENSEN_MEANS } from "./HORSE_JENSEN_MEANS";

/** The horse's profile: its names, bands, girth law, body and gaits. */
export const HORSE_PROFILE: AutoMovieArchetypeEquine.IProfile = {
  archetype: "horse",
  names: {
    saddle: "saddle horse",
    harness: "driving horse",
    both: "postilion horse",
    pack: "pack horse",
    bare: "untacked horse",
    bareback: "bareback horse",
    sidesaddle: "side-saddle horse",
    surcingle: "vaulting horse",
  },
  bands: HORSE_BANDS,
  girth: (withers: number): number =>
    (withers * HORSE_JENSEN_MEANS.girth) / HORSE_JENSEN_MEANS.withers,
  body: HORSE_BODY,
  table: AutoMovieArchetypeEquineGait.TABLE,
};
