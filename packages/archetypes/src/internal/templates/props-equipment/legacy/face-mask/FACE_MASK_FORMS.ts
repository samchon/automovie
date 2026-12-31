import type { AutoMovieArchetypeFaceMask } from "../../../../../templates/props/AutoMovieArchetypeFaceMask";

/** What each named mask is made as. */
export const FACE_MASK_FORMS: Readonly<
  Record<AutoMovieArchetypeFaceMask.Kind, AutoMovieArchetypeFaceMask.IForm>
> = {
  pleatedSurgical: { shell: "flat", pleated: true },
  cloth: { shell: "seamed" },
  respirator: { shell: "cup" },
};
