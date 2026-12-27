import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * Thickness of the solid steel sheet that weighs as much as a mail shirt of the same
 * outline.
 *
 * @reference [Bauforumstahl EPD 2018](https://steelconstruction.info/upload/Wiki-Files/6/64/Bauforumstahl_EPD_2018.pdf#page=3):
 *   p. 3, density of steel 7850 kg in each cubic metre; says nothing of the
 *   shirt's weave or alloy.
 */
export const MAIL_THICKNESS: IAutoMovieModelLaw<AutoMovieArchetypeArmour.Dimension> = {
  source: "Bauforumstahl2018 steel density",
  inputs: [
    { dimension: "mass", unit: "kg", minimum: 0 },
    { dimension: "sheetWidth", unit: "m", minimum: 0 },
    { dimension: "height", unit: "m", minimum: 0 },
  ],
  value: {
    operator: "/",
    left: {
      operator: "/",
      left: { dimension: "mass" },
      right: MATERIAL_DENSITIES.steel,
    },
    right: {
      operator: "*",
      left: { dimension: "sheetWidth" },
      right: { dimension: "height" },
    },
  },
  unit: "m",
};
