import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_CONSTRUCTION } from "./OX_CONSTRUCTION";

/**
 * The Kathani bullock's ears: the length is the survey's mean
 * (`OX_BODY_MEASURES`), and the thickness is authored.
 */
export const OX_EARS: Readonly<AutoMovieArchetypeOx.IEars> = {
  length: OX_BODY_MEASURES.ear,
  radius: OX_BODY_MEASURES.ear * OX_CONSTRUCTION.earRadius,
  color: "#8a6a46",
};
