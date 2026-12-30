import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { BICYCLE_REFERENCE } from "./BICYCLE_REFERENCE";
import { BICYCLE_UNITS } from "./BICYCLE_UNITS";
import { pitchRadius } from "./pitchRadius";

type Dimension = AutoMovieArchetypeBicycle.Dimension;

const ANGLE: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: 90,
  open: "both",
  required: true,
  unit: "degrees",
  source: "Forward road geometry measured from horizontal and turns from the straight or upright bicycle.",
};

/** A bicycle's draw: the author's sizes over those of the reference road bicycle. */
export function drawBicycle(
  params: AutoMovieArchetypeBicycle.IParams,
  build: AutoMovieArchetypeBicycle.IBuild,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const [gear] = params.gears;
  return withReference<Dimension>(
    {
      family: "bicycle",
      seed,
      units: BICYCLE_UNITS,
      fixed: params,
      limits: {
        headAngle: ANGLE,
        seatAngle: ANGLE,
        lean: ANGLE,
        steeringLock: ANGLE,
        ...(params.stem === undefined
          ? {}
          : { stem: authoredLimit<Dimension>("m", "The stem has a length.") }),
        ...(params.seatTube === undefined
          ? {}
          : { seatTube: authoredLimit<Dimension>("m", "The seat tube has a length.") }),
      },
      laws: {
        ...(gear === undefined ? {} : {
          chainStep: difference<Dimension>(
            pitchRadius(gear.chainring, build.chain.pitch),
            pitchRadius(gear.sprocket, build.chain.pitch),
          ),
          // Either straight run touches both wheels, square to their radii.
          chainRun: { type: "offset" as const, distance: "chainstay" as const, perpendicular: "chainStep" as const, sense: "positive" as const },
          chainLean: { type: "inclination" as const, rise: "chainStep" as const, run: "chainRun" as const },
        }),
        ...(params.seatTube === undefined
          ? { seatTube: scaled(build.seatTube, quantity<Dimension>("saddleHeight")) }
          : {}),
      },
      constraints: [
        {
          terms: { chainstay: 1, wheelDiameter: -0.5, tyreGap: -1, frameTube: -0.5 },
          minimum: 0,
          reason: "The rear wheel turns behind the bottom bracket.",
        },
        {
          terms: { saddleHeight: 1, seatTube: -1 },
          minimum: 0,
          open: "minimum",
          reason: "A seat post carries the saddle over the seat tube.",
        },
        ...(gear === undefined ? [] : [{
          terms: { rearHub: 1, chainLine: -2 },
          minimum: 0,
          reason: "The sprocket sits on the rear hub.",
        }]),
        {
          terms: { rearHub: 1, tyreWidth: -1, tyreGap: -2 },
          minimum: 0,
          reason: "The rear tyre runs between the stays.",
        },
        {
          terms: { frontHub: 1, tyreWidth: -1, tyreGap: -2 },
          minimum: 0,
          reason: "The front tyre runs between the fork's blades.",
        },
      ],
      choices:
        params.stem === undefined
          ? {
              // Syncros RR 2.0 model 288123, -6 degrees, eight stock lengths.
              // https://www.syncros.com/in/en/product/syncros-rr-2-0-stem
              stemSize: {
                options: {
                  "70mm": { figures: { stem: 0.07 } },
                  "80mm": { figures: { stem: 0.08 } },
                  "90mm": { figures: { stem: 0.09 } },
                  "100mm": { figures: { stem: 0.1 } },
                  "110mm": { figures: { stem: 0.11 } },
                  "120mm": { figures: { stem: 0.12 } },
                  "130mm": { figures: { stem: 0.13 } },
                  "140mm": { figures: { stem: 0.14 } },
                },
              },
            }
          : undefined,
    },
    gear === undefined ? { ...BICYCLE_REFERENCE, chainLine: undefined } : BICYCLE_REFERENCE,
  );
}
