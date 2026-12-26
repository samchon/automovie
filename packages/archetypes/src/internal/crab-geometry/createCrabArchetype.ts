import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { drawJointedBodies } from "../jointed-legs/drawJointedBodies";
import { strayRides } from "../jointed-legs/strayRides";
import { CRAB_BUILD } from "./CRAB_BUILD";
import { CRAB_COLORS } from "./CRAB_COLORS";
import { CRAB_UNITS } from "./CRAB_UNITS";

/** A shell on jointed legs, with raised claws. */
export function createCrabArchetype(
  params: AutoMovieArchetypeCrab.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrab.Affordance,
  AutoMovieArchetypeCrab.Dimension
> {
  const { location, id, build, colors, detail, ...fixed } = params;
  const made = { ...CRAB_BUILD, ...build };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeCrab.Affordance, AutoMovieArchetypeCrab.Dimension> = {
    type: "model",
    location,
    id: id ?? "crab",
    name: "crab",
    draw: {
      family: "crab",
      units: CRAB_UNITS,
      seed,
      fixed,
      limits: authoredLimits(CRAB_UNITS, {
        width: "The shell is broad.",
        mass: "The crab weighs something.",
      }),
      constraints: strayRides(made),
    },
    ...declareJointedBuild<
      AutoMovieArchetypeCrab.Dimension,
      AutoMovieArchetypeCrab.Affordance
    >(made, { dimension: "width" }, { ...CRAB_COLORS, ...colors }),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: drawJointedBodies<AutoMovieArchetypeCrab.Dimension>(made, { dimension: "width" }),
  });
}
