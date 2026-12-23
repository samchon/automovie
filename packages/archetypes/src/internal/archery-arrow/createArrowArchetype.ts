import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ARROW_BANDS } from "./ARROW_BANDS";
import { ARROW_MODELS } from "./ARROW_MODELS";
import { ARROW_UNITS } from "./ARROW_UNITS";
import { declareArrow } from "./declareArrow";

/** Declare one of the two historical war arrows. */
export function createArrowArchetype(
  params: AutoMovieArchetypeArrow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeArrow.Affordance,
  AutoMovieArchetypeArrow.Dimension
> {
  const {
    location: _location,
    id: _id,
    model,
    ground: _ground,
    head,
    fletching,
    ...sizes
  } = params;
  const fixed: Partial<Record<AutoMovieArchetypeArrow.Dimension, number>> = {
    ...sizes,
  };
  if (head !== undefined) {
    fixed.headLength = head.length;
    fixed.headWidth = head.width;
    fixed.headMass = head.mass;
  }
  if (fletching !== undefined) {
    fixed.featherLength = fletching.length;
    fixed.featherHeight = fletching.height;
    fixed.featherPlace = fletching.place;
    fixed.featherMass = fletching.mass;
  }
  const within = (
    source: string,
  ): IAutoMovieModelLimit<AutoMovieArchetypeArrow.Dimension> => ({
    required: true,
    minimum: 0,
    maximum: "length",
    open: "both",
    unit: "m",
    source,
  });
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeArrow.Dimension> = {
    family: "arrow",
    units: ARROW_UNITS,
    seed,
    fixed,
    bands: ARROW_BANDS,
    limits: {
      pinch: {
        required: true,
        minimum: 0,
        maximum: "length",
        open: "both",
        unit: "m",
        source: "Authored nocking pinch distance ahead of the nock.",
      },
      dragCoefficient: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "",
        source: "Authored drag coefficient on the circular shaft cross-section.",
      },
      ...(head === undefined
        ? {}
        : {
            headLength: within("The head is a part of the arrow's length."),
            headWidth: authoredLimit("m", "The head has a width."),
            headMass: authoredLimit("kg", "The head has a mass."),
          }),
      ...(fletching === undefined
        ? {}
        : {
            featherLength: within("The feathers lie on the arrow's length."),
            featherHeight: authoredLimit("m", "A feather stands off the shaft."),
            featherPlace: within("The feathers start ahead of the nock."),
            featherMass: authoredLimit("kg", "The feathers have a mass."),
          }),
    },
    // @todo The relation of a grip that lies wholly on its part replaces this.
    constraints: [
      {
        terms: { pinch: 1.5, length: -1 },
        maximum: 0,
        reason: "Nocking pinch handle must lie on the shaft.",
      },
    ],
    choices: {
      model: {
        value: model,
        options: {
          westminster: { figures: ARROW_MODELS.westminster },
          az472: {
            figures: ARROW_MODELS.az472,
            limits: {
              diameter: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured shaft diameter of the AZ472/19 specimen.",
              },
            },
          },
        },
      },
    },
  };
  return declareArrow(draw, params);
}
