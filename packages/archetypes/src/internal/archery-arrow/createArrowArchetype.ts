import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { ARROW_BANDS } from "./ARROW_BANDS";
import { ARROW_MODELS } from "./ARROW_MODELS";
import { ARROW_UNITS } from "./ARROW_UNITS";
import { FEATHER_THICKNESS } from "./FEATHER_THICKNESS";
import { declareArrow } from "./declareArrow";

/** Declare one of the two historical war arrows, or one of its author's own sizes. */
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
    colors: _colors,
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
    fixed.featherThickness = fletching.thickness ?? FEATHER_THICKNESS;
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
            featherThickness: authoredLimit("m", "A feather has a thickness."),
            featherPlace: within("The feathers start ahead of the nock."),
            featherMass: authoredLimit("kg", "The feathers have a mass."),
          }),
    },
    choices: {
      model: modelChoice<AutoMovieArchetypeArrow.Dimension>(
        model,
        ARROW_MODELS,
        ARROW_UNITS,
        {
          length: "The arrow reaches from its nock to its point.",
          diameter: "The shaft has a diameter.",
          mass: "The arrow has a mass.",
        },
        {
          westminster: { bands: ARROW_BANDS },
          az472: {
            bands: ARROW_BANDS,
            limits: {
              diameter: authoredLimit(
                "m",
                "Measured shaft diameter of the AZ472/19 specimen.",
              ),
            },
          },
        },
      ),
    },
  };
  return declareArrow(draw, params);
}
