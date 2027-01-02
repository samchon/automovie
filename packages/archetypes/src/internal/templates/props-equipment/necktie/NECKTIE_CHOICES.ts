import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeNecktie } from "../../../../templates/props/AutoMovieArchetypeNecktie";

export const NECKTIE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeNecktie.Kind>({
    necktie: true,
    bowtie: true,
  }),
} as const;
