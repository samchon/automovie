import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";

/** What each named block is by its traits. */
export const KERB_FORMS: Readonly<
  Record<AutoMovieArchetypeKerb.Kind, Readonly<AutoMovieArchetypeKerb.IForm>>
> = {
  kerb: { name: "kerb", bedded: true, color: "#9a9a96" },
  step: { name: "step", bedded: false, color: "#b8b2a7" },
};
