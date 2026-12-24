import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { SPIDER_BUILD } from "./SPIDER_BUILD";
import { SPIDER_UNITS } from "./SPIDER_UNITS";

/** A fore body with an abdomen on its stalk and jointed legs. */
export function createSpiderArchetype(
  params: AutoMovieArchetypeSpider.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpider.Affordance,
  AutoMovieArchetypeSpider.Dimension
> {
  const { location, id, build, ...fixed } = params;
  return {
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
    },
    ...declareJointedBuild<
      AutoMovieArchetypeSpider.Dimension,
      AutoMovieArchetypeSpider.Affordance
    >({ ...SPIDER_BUILD, ...build }, { dimension: "length" }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
