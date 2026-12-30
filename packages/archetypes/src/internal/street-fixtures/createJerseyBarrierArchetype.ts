import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { pickSizes } from "../authored-measures/pickSizes";
import { foreignSizes } from "../authored-measures/foreignSizes";
import type { ObstacleDimension } from "../mounted-fixtures/ObstacleDimension";
import { fixtureDrawObstacle } from "../mounted-fixtures/fixtureDrawObstacle";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { declareJerseyBarrier } from "./declareJerseyBarrier";

/** Declare a concrete road barrier. */
export function createJerseyBarrierArchetype(
  params: AutoMovieArchetypeJerseyBarrier.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJerseyBarrier.Affordance, Dimension> {
  return declareJerseyBarrier(params, {
    family: "obstacle",
    units: fixtureDrawObstacle,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(fixtureDrawObstacle) as Dimension[]),
    bands: OBSTACLE_BANDS.jerseyBarrier,
    limits: {
      lowerAngle: {
        unit: "degrees",
        minimum: 0,
        maximum: 90,
        open: "minimum",
        source: "The lower face rises from the ground and does not lean out.",
      },
    },
    laws: {
      lowerRun: { type: "run", rise: "lowerFace", angle: "lowerAngle" },
    },
    constraints: [
      {
        terms: { height: 1, curb: -1, lowerFace: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The barrier's upper faces rise from its lower ones.",
      },
      {
        terms: { width: 1, lowerRun: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The barrier's lower faces end before they meet.",
      },
    ],
    choices: {
      parts: foreignSizes(fixtureDrawObstacle, [
        "length",
        "height",
        "width",
        "top",
        "curb",
        "lowerFace",
        "lowerAngle",
        "lowerRun",
        "massPerMetre",
      ]),
    },
  });
}
type Dimension = ObstacleDimension;
