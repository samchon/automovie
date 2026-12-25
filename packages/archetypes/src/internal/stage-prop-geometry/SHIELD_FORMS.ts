import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

const { foamRubber, pine, steel } = MATERIAL_DENSITIES;

/** What each kind is built of where its author says nothing. */
export const SHIELD_FORMS: Readonly<
  Record<AutoMovieArchetypeShield.Kind, Readonly<AutoMovieArchetypeShield.IForm>>
> = {
  buckler: {
    name: "buckler",
    hold: "centre",
    edge: "plain",
    material: "composite",
    acoustic: "metal",
    color: "#8a8d91",
    density: steel,
  },
  round: {
    name: "round shield",
    hold: "centre",
    edge: "bound",
    material: "composite",
    acoustic: "wood",
    color: "#a9825a",
    density: pine,
  },
  strapped: {
    name: "strapped stage shield",
    hold: "strapped",
    edge: "plain",
    material: "foam",
    acoustic: "soft",
    color: "#a9825a",
    density: foamRubber,
  },
};
