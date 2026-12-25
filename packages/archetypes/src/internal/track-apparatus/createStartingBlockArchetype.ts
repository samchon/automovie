import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { STARTING_BLOCK_MODELS } from "./STARTING_BLOCK_MODELS";
import { STARTING_BLOCK_REFERENCE } from "./STARTING_BLOCK_REFERENCE";
import { STARTING_BLOCK_UNITS } from "./STARTING_BLOCK_UNITS";
import { declareStartingBlock } from "./declareStartingBlock";

type Dimension = AutoMovieArchetypeStartingBlock.Dimension;

const TILT = {
  unit: "degrees",
  minimum: 0,
  maximum: 90,
  required: true,
  source: "Footplate tilt from upright",
} as const;

/** Declare a sprinter's starting block. */
export function createStartingBlockArchetype(
  params: AutoMovieArchetypeStartingBlock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingBlock.Affordance,
  Dimension
> {
  return declareStartingBlock(
    withReference<Dimension>(
      {
        family: "startingBlock",
        units: STARTING_BLOCK_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(STARTING_BLOCK_UNITS, {
            spacing: "The rear plate stands behind the front one.",
            plateThickness: "A plate has a thickness.",
            railHeight: "The rail has a height.",
          }),
          angle: TILT,
          rearAngle: TILT,
          setback: {
            unit: "m",
            minimum: 0,
            maximum: null,
            required: true,
            source: "The front plate stands on the rail.",
          },
        },
        laws: {
          railHeight: scaled(0.5, quantity<Dimension>("rail")),
          rearAngle: scaled(1, quantity<Dimension>("angle")),
        },
        choices: {
          model: modelChoice<Dimension>(
            params.model,
            STARTING_BLOCK_MODELS,
            STARTING_BLOCK_UNITS,
            {
              rail: "The rail has a width.",
              railLength: "The rail has a length.",
              plateWidth: "The plates have a width.",
              plateHeight: "The plates have a height.",
              mass: "Weigh the block.",
            },
          ),
        },
      },
      STARTING_BLOCK_REFERENCE,
    ),
    params,
  );
}
