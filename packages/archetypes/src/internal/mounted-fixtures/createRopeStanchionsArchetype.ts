import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { limitWithin } from "../authored-measures/limitWithin";
import { optionalLimit } from "../authored-measures/optionalLimit";
import type { ObstacleDimension } from "./ObstacleDimension";
import { declareRopeStanchions } from "./declareRopeStanchions";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

/** Declare two stanchions with a rope between them. */
export function createRopeStanchionsArchetype(
  params: AutoMovieArchetypeRopeStanchions.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  Dimension
> {
  const measured = "Measure the installed component in metres.";
  return declareRopeStanchions(params, {
    family: "obstacle",
    units: fixtureDrawObstacle,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(fixtureDrawObstacle) as Dimension[]),
    limits: {
      length: authoredLimit("m", measured),
      height: authoredLimit("m", measured),
      base: authoredLimit("m", measured),
      ropeDiameter: authoredLimit("m", measured),
      post: limitWithin("m", "length", measured),
      plate: limitWithin("m", "height", measured),
      sag: optionalLimit("m", "The rope's middle hangs below its ends."),
      mass: authoredLimit("kg", "Weigh the assembled obstacle in kilograms."),
    },
    constraints:
      params.sag === undefined
        ? []
        : [
            {
              terms: { height: 1, ropeDiameter: -1, sag: -1 },
              minimum: 0,
              reason: "The rope hangs clear of the ground.",
            },
          ],
    choices: {
      parts: foreignSizes(fixtureDrawObstacle, [
        "length", "height", "post", "base", "ropeDiameter", "plate", "sag", "mass",
      ]),
    },
  });
}

type Dimension = ObstacleDimension;
