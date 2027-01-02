import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeFaceMask } from "../../../../templates/props/AutoMovieArchetypeFaceMask";

export const FACE_MASK_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeFaceMask.Kind>({
    pleatedSurgical: true,
    cloth: true,
    respirator: true,
  }),
} as const;
