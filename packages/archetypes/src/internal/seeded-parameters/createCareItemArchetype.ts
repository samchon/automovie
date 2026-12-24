import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { createCombArchetype } from "../handheld-accessories/createCombArchetype";
import { createLipstickArchetype } from "../handheld-accessories/createLipstickArchetype";
import { createShavingRazorArchetype } from "../handheld-accessories/createShavingRazorArchetype";
import { createSqueezeTubeArchetype } from "../handheld-accessories/createSqueezeTubeArchetype";
import { createTissueArchetype } from "../handheld-accessories/createTissueArchetype";
import { createToothbrushArchetype } from "../handheld-accessories/createToothbrushArchetype";

/** Build the personal-care prop selected by a saved recipe. */
export function createCareItemArchetype(
  params: AutoMovieArchetypeCareItem.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCareItem.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  switch (params.kind) {
    case "toothbrush":
      return createToothbrushArchetype(params, seed);
    case "comb":
      return createCombArchetype(params, seed);
    case "tissue":
      return createTissueArchetype(params, seed);
    case "razor":
      return createShavingRazorArchetype(params, seed);
    case "lipstick":
      return createLipstickArchetype(params, seed);
    case "tube":
      return createSqueezeTubeArchetype(params, seed);
  }
}
