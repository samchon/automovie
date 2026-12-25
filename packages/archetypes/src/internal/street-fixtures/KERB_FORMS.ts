import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { KERB_COLOR } from "./KERB_COLOR";

/** What each named block is by its traits. */
export const KERB_FORMS: Readonly<
  Record<AutoMovieArchetypeKerb.Kind, Readonly<AutoMovieArchetypeKerb.IForm>>
> = {
  kerb: { name: "kerb", bedded: true, color: KERB_COLOR },
  step: { name: "step", bedded: false, color: "#b8b2a7" },
};
