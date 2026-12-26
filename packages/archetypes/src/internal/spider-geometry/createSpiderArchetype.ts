import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { drawJointedBodies } from "../jointed-legs/drawJointedBodies";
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
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: drawJointedBodies<AutoMovieArchetypeSpider.Dimension>(made, { dimension: "length" }),
  });
}
