import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { BICYCLE_REFERENCE } from "./BICYCLE_REFERENCE";
import { BICYCLE_UNITS } from "./BICYCLE_UNITS";

type Dimension = AutoMovieArchetypeBicycle.Dimension;

const ANGLE: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: 90,
  open: "both",
  required: true,
  unit: "degrees",
  source: "Forward road geometry measured from horizontal and turns from the straight or upright bicycle.",
};

/** A bicycle's draw: the author's sizes over an authored road bicycle's. */
export function drawBicycle(
  params: AutoMovieArchetypeBicycle.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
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
      laws:
        params.seatTube === undefined
          ? { seatTube: scaled(SEAT_TUBE, quantity<Dimension>("saddleHeight")) }
          : undefined,
      constraints: [
        {
          terms: { chainstay: 1, wheelDiameter: -0.5, tyreGap: -1, frameTube: -0.5 },
          minimum: 0,
          reason: "The rear wheel turns behind the bottom bracket.",
        },
        {
          terms: { bottomBracket: 1, crank: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The pedals pass over the ground.",
        },
        {
          terms: { saddleHeight: 1, seatTube: -1 },
          minimum: 0,
          open: "minimum",
          reason: "A seat post carries the saddle over the seat tube.",
        },
        {
          terms: { rearHub: 1, chainLine: -2 },
          minimum: 0,
          reason: "The sprocket sits on the rear hub.",
        },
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
                options: Object.fromEntries(
                  [70, 80, 90, 100, 110, 120, 130, 140].map((length) => [
                    `${length}mm`,
                    { figures: { stem: length / 1000 } },
                  ]),
                ),
              },
            }
          : undefined,
    },
    BICYCLE_REFERENCE,
  );
}

/** Lengths of a frame's seat tube over its saddle's height, for a post above it. */
const SEAT_TUBE: number = 0.72;
