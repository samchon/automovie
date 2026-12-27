import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { ANIMAL_DETAILS } from "../animal-detail/ANIMAL_DETAILS";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { dressModel } from "../detail-forms/dressModel";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { strayRides } from "../jointed-legs/strayRides";
import { SPIDER_BUILD } from "./SPIDER_BUILD";
import { SPIDER_COLORS } from "./SPIDER_COLORS";
import { SPIDER_UNITS } from "./SPIDER_UNITS";

/** A fore body with an abdomen on its stalk and jointed legs. */
export function createSpiderArchetype(
  params: AutoMovieArchetypeSpider.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpider.Affordance,
  AutoMovieArchetypeSpider.Dimension
> {
  const { location, id, build, colors, detail, ...fixed } = params;
  const made = { ...SPIDER_BUILD, ...build };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeSpider.Affordance, AutoMovieArchetypeSpider.Dimension> = {
    type: "model",
    location,
    id: id ?? "spider",
    name: "spider",
    draw: {
      family: "spider",
      units: SPIDER_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SPIDER_UNITS, {
        length: "The spider has a body.",
        mass: "The spider weighs something.",
      }),
      constraints: strayRides(made),
    },
    ...declareJointedBuild<
      AutoMovieArchetypeSpider.Dimension,
      AutoMovieArchetypeSpider.Affordance
    >(made, { dimension: "length" }, { ...SPIDER_COLORS, ...colors }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
  return dressModel(model, detail, ANIMAL_DETAILS.spider);
}
