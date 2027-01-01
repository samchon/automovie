import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeHeadphones } from "../../../../templates/props/AutoMovieArchetypeHeadphones";

export const HEADPHONES_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeHeadphones.Kind>({
    overEar: true,
    onEar: true,
  }),
} as const;
