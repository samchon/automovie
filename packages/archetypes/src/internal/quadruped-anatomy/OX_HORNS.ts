import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_CONSTRUCTION } from "./OX_CONSTRUCTION";

/**
 * The Kathani bullock's horns: the length is the survey's mean
 * (`OX_BODY_MEASURES`), and the thickness, the lean and the places of the bases
 * are authored.
 */
export const OX_HORNS: Readonly<AutoMovieArchetypeOx.IHorns> = {
  length: OX_BODY_MEASURES.horn,
  radius: OX_BODY_MEASURES.horn * OX_CONSTRUCTION.hornRadius,
  lean: 45,
  apart: 0.5,
  rise: 0.5,
  color: "#c0ac7a",
};
