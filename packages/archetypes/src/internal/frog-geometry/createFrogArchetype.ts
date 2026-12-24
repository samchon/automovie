import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { FROG_BUILD } from "./FROG_BUILD";
import { FROG_UNITS } from "./FROG_UNITS";

/** A trunk and a head on folded hind legs and forelegs. */
export function createFrogArchetype(
  params: AutoMovieArchetypeFrog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFrog.Affordance,
  AutoMovieArchetypeFrog.Dimension
> {
  const { location, id, build, ...fixed } = params;
  return {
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
    },
    ...declareJointedBuild<
      AutoMovieArchetypeFrog.Dimension,
      AutoMovieArchetypeFrog.Affordance
    >({ ...FROG_BUILD, ...build }, { dimension: "length" }),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
