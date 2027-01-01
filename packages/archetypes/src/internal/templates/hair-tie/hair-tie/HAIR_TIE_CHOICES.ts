import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeHairTie } from "../../../../templates/props/AutoMovieArchetypeHairTie";

export const HAIR_TIE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeHairTie.Kind>({
    elasticBand: true,
    scrunchie: true,
  }),
} as const;
