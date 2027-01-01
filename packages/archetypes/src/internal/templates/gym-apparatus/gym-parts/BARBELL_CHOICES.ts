import type { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";
import { BARBELL_BANDS } from "../load-models/BARBELL_BANDS";

export const BARBELL_CHOICES = {
  kind: Object.keys(BARBELL_BANDS) as readonly AutoMovieArchetypeBarbell.Kind[],
} as const;
