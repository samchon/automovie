import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { STAGE_FOOTWEAR_REFERENCE } from "./STAGE_FOOTWEAR_REFERENCE";
import { STAGE_FOOTWEAR_UNITS } from "./STAGE_FOOTWEAR_UNITS";
import { declareStageFootwear } from "./declareStageFootwear";

/** Declare an open stage shoe or sock. */
export function createStageFootwearArchetype(
  params: AutoMovieArchetypeStageFootwear.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFootwear.Affordance,
  Dimension
> {
  const { colors, kind, location, id, sheet: _sheet, ...fixed } = params;
  return declareStageFootwear(
    withReference<Dimension>(
      {
        family: "stageFootwear",
        units: STAGE_FOOTWEAR_UNITS,
        seed,
        fixed,
        limits: {
          ...authoredLimits<Dimension>(STAGE_FOOTWEAR_UNITS, {
            length: "Supply clear footwear cavity length in metres.",
            width: "Supply clear footwear cavity width in metres.",
            height: "Supply footwear wall height above the sole in metres.",
            mass: "Supply the weighed footwear in kilograms.",
          }),
          ...authoredLimits<Dimension>(STAGE_FOOTWEAR_UNITS, {
            toeDepth: "The toe has a rounding.",
          }),
        },
        laws: {
          // Estimated: the toe rounds off over a quarter of the width.
          toeDepth: scaled(0.25, quantity<Dimension>("width")),
        },
        constraints: [
          {
            terms: { length: 1, toeDepth: -1, heelSeat: -1 },
            minimum: 0,
            reason: "The toe rounds off ahead of the heel's seat.",
          },
          {
            terms: { width: 1, pullSpan: -1 },
            minimum: 0,
            reason: "The pull stands within the heel's width.",
          },
          {
            terms: { pullBack: 1, pullDiameter: -0.5 },
            minimum: 0,
            reason: "The pull stands clear behind the heel.",
          },
        ],
        choices: {
          kind: { value: kind, options: { shoe: {}, sock: {} } },
        },
      },
      STAGE_FOOTWEAR_REFERENCE[kind],
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeStageFootwear.Dimension;
