import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { STAGE_CASING } from "./STAGE_CASING";
import { STAGE_CASING_REFERENCE } from "./STAGE_CASING_REFERENCE";
import { STAGE_CASING_UNITS } from "./STAGE_CASING_UNITS";
import { declareStageCasing } from "./declareStageCasing";

/** What each model is called. */
const NAMES = {
  springfield: "spent .30-06 casing",
  specimen: "spent casing",
} as const;

/** Declare the catalogued rifle casing or one of its author's own sizes. */
export function createStageCasingArchetype(
  params: AutoMovieArchetypeStageCasing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageCasing.Affordance,
  Dimension
> {
  const { model = "springfield" } = params;
  const { colors: _colors, ...fixed } = params;
  return declareStageCasing(
    withReference<Dimension>(
      {
        family: "stageCasing",
        units: STAGE_CASING_UNITS,
        fixed,
        constraints: [
          {
            terms: { diameter: 1, groove: -1 },
            minimum: 0,
            reason: "The groove is cut below the rim.",
          },
          {
            terms: { base: 1, groove: -1 },
            minimum: 0,
            reason: "The groove is cut into the body.",
          },
          {
            terms: { head: 1, lip: -1, grooveLength: -2 },
            minimum: 0,
            reason: "The solid head holds the rim and the groove.",
          },
          {
            terms: {
              length: 1,
              neckLength: -1,
              shoulderLength: -1,
              head: -1,
            },
            minimum: 0,
            reason: "The body reaches from the head to the shoulder.",
          },
          {
            terms: { shoulder: 1, neck: -1 },
            minimum: 0,
            reason: "The shoulder narrows to the neck.",
          },
          {
            terms: { neck: 0.5, wall: -1 },
            minimum: 0,
            reason: "The neck is open.",
          },
        ],
        choices: {
          model: modelChoice<Dimension>(
            model,
            { springfield: STAGE_CASING },
            STAGE_CASING_UNITS,
            {
              length: "The author's casing has a length.",
              base: "The author's casing has a base.",
              diameter: "The author's casing has a rim.",
              neck: "The author's casing has a neck.",
            },
          ),
        },
      },
      STAGE_CASING_REFERENCE,
    ),
    params,
    NAMES[model],
  );
}

type Dimension = AutoMovieArchetypeStageCasing.Dimension;
