import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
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
  const own = params.model === "specimen";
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
            ...(own
              ? {
                  rail: "The specimen's rail has a width.",
                  railLength: "The specimen's rail has a length.",
                  plateWidth: "The specimen's plates have a width.",
                  plateHeight: "The specimen's plates have a height.",
                  mass: "Weigh the specimen.",
                }
              : {}),
          }),
          ...statedLimits<Dimension>(params, STARTING_BLOCK_UNITS, {
            railHeight: "The rail has a height.",
          }),
          angle: TILT,
          ...(params.rearAngle === undefined ? {} : { rearAngle: TILT }),
          setback: {
            unit: "m",
            minimum: 0,
            maximum: null,
            required: true,
            source: "The front plate stands on the rail.",
          },
        },
        laws: openLaws<Dimension>(params, {
          railHeight: scaled(0.5, quantity<Dimension>("rail")),
          rearAngle: scaled(1, quantity<Dimension>("angle")),
        }),
        choices: {
          model: own
            ? { value: "specimen", options: { specimen: {} } }
            : {
                value: params.model,
                options: {
                  "PBS-01": { figures: STARTING_BLOCK_MODELS["PBS-01"] },
                  "PBS15-02-W": { figures: STARTING_BLOCK_MODELS["PBS15-02-W"] },
                },
              },
        },
      },
      STARTING_BLOCK_REFERENCE,
    ),
    params,
  );
}
