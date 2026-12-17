import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";

/** Realize the calibrated sources and seal both orbital trims on their original host. */
export function humanBodyLawSurface(
  body: IAutoMovieHumanBodyLaw.IDefinition,
): IAutoMovieConstructionRealization.IMesh {
  const plan: IAutoMovieHumanEyelid.IBodyOpenings =
    AutoMovieHumanHeadEyeMargin.prepareBody(body);
  const host: IAutoMovieConstructionRealization.IRealization =
    AutoMovieCoreConstruction.realize(plan.construction, {
      chord: body.lane.limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES,
      sources: body.lane.sourceParts,
      skin: true,
    });
  if (host.diagnostics.length > 0)
    throw new Error(host.diagnostics.map(({ node, detail }) => `${node}: ${detail}`).join("\n"));
  return AutoMovieHumanHeadEyeMargin.finish(plan.openings, host);
}
