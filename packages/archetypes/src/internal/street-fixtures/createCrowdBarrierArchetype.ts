import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import type { ObstacleDimension } from "../mounted-fixtures/ObstacleDimension";
import { fixtureDrawObstacle } from "../mounted-fixtures/fixtureDrawObstacle";
import { declareCrowdBarrier } from "./declareCrowdBarrier";

/** Declare a steel crowd barrier. */
export function createCrowdBarrierArchetype(
  params: AutoMovieArchetypeCrowdBarrier.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCrowdBarrier.Affordance, Dimension> {
  const length = authoredLimit<Dimension>(
    "m",
    "Measure the installed component in metres.",
  );
  return declareCrowdBarrier(params, {
    family: "obstacle",
    units: fixtureDrawObstacle,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(fixtureDrawObstacle) as Dimension[]),
    limits: {
      length,
      height: length,
      tube: length,
      spacing: length,
      foot: length,
      bottomRail: { ...length, maximum: "height", open: "both" },
      picket: { ...length, maximum: "spacing", open: "both" },
      mass: authoredLimit("kg", "Weigh the assembled obstacle in kilograms."),
    },
    choices: {
      parts: foreignSizes(fixtureDrawObstacle, [
        "length",
        "height",
        "tube",
        "spacing",
        "foot",
        "bottomRail",
        "picket",
        "mass",
      ]),
    },
  });
}
type Dimension = ObstacleDimension;
