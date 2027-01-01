import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";

export const BARBELL_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeBarbell.Kind>({
    mens: true,
    womens: true,
  }),
} as const;
