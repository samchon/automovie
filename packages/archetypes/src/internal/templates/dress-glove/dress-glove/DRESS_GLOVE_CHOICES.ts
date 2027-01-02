import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeDressGlove } from "../../../../templates/props/AutoMovieArchetypeDressGlove";

export const DRESS_GLOVE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeDressGlove.Kind>({
    leather: true,
    knit: true,
    medical: true,
  }),
} as const;
