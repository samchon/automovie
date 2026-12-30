import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_CONSTRUCTION } from "./OX_CONSTRUCTION";

/**
 * The Kathani bullock's ears: the length is the survey's mean
 * (`OX_BODY_MEASURES`), and the thickness is estimated.
 */
export const OX_EARS: Readonly<AutoMovieArchetypeOx.IEars> = {
  length: OX_BODY_MEASURES.ear,
  radius: { operator: "*", left: OX_BODY_MEASURES.ear, right: OX_CONSTRUCTION.earRadius },
};
