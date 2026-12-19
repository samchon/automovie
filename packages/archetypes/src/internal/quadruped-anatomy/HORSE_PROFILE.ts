import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { HORSE_BODY } from "./HORSE_BODY";
import { HORSE_GIRTH } from "./HORSE_GIRTH";

/** The horse's profile: its names, bands, girth and body. */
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
  girth: HORSE_GIRTH,
  body: HORSE_BODY,
};
