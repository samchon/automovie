import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { drawJointedBodies } from "../jointed-legs/drawJointedBodies";
import { strayRides } from "../jointed-legs/strayRides";
import { FROG_BUILD } from "./FROG_BUILD";
import { FROG_COLORS } from "./FROG_COLORS";
import { FROG_UNITS } from "./FROG_UNITS";

/** A trunk and a head on folded hind legs and forelegs. */
export function createFrogArchetype(
  params: AutoMovieArchetypeFrog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFrog.Affordance,
  AutoMovieArchetypeFrog.Dimension
> {
  const { location, id, build, colors, detail, ...fixed } = params;
  const made = { ...FROG_BUILD, ...build };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeFrog.Affordance, AutoMovieArchetypeFrog.Dimension> = {
    type: "model",
    location,
    id: id ?? "frog",
    name: "frog",
    draw: {
      family: "frog",
      units: FROG_UNITS,
      seed,
      fixed,
      limits: authoredLimits(FROG_UNITS, {
        length: "The frog has a body.",
        mass: "The frog weighs something.",
      }),
      constraints: strayRides(made),
    },
    ...declareJointedBuild<
      AutoMovieArchetypeFrog.Dimension,
      AutoMovieArchetypeFrog.Affordance
    >(made, { dimension: "length" }, { ...FROG_COLORS, ...colors }),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: drawJointedBodies<AutoMovieArchetypeFrog.Dimension>(made, { dimension: "length" }),
  });
}
