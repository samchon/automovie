import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { CANE_BANDS } from "./CANE_BANDS";
import type { IMobilityAidInputs } from "./IMobilityAidInputs";
import { INFUSION_STAND_BANDS } from "./INFUSION_STAND_BANDS";
import { MOBILITY_AID_MODELS } from "./MOBILITY_AID_MODELS";
import { MOBILITY_AID_UNITS } from "./MOBILITY_AID_UNITS";
import { WALKER_BANDS } from "./WALKER_BANDS";
import { WALKER_HANDLE_HEIGHTS } from "./WALKER_HANDLE_HEIGHTS";

/**
 * The dimensions of a cane, a walking frame or an infusion stand, a maker's or
 * the author's own. A published frame is Drive's adult or junior model whole,
 * its handle height in that model's own range.
 *
 * @param constraints What else the stated sizes must keep.
 */
export function drawMobilityAid(
  kind: AutoMovieArchetypeMobilityAid.Kind,
  params: IMobilityAidInputs,
  seed: number | undefined,
  constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [],
): IAutoMovieModelDraw<Dimension> {
  const {
    location: _location,
    id: _id,
    kind: _kind,
    variant: _variant,
    build: _build,
    colors: _colors,
    sizes,
    model,
    ...fixed
  } = params;
  const span = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured span of this device.",
  } as const;
  return {
    family: "mobilityAid",
    units: MOBILITY_AID_UNITS,
    seed,
    fixed,
    constraints,
    choices: {
      kind: {
        value: kind,
        options: {
          cane: {
            limits: {
              mass: {
                ...span,
                unit: "kg",
                source: "Weight of the complete cane.",
              },
              handleDiameter: { ...span, maximum: "height", open: "both" },
              handleLength: { ...span, minimum: "diameter" },
            },
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes,
                CANE_BANDS,
                MOBILITY_AID_UNITS,
              ),
            },
          },
          walker: {
            limits: {
              diameter: {
                ...span,
                maximum: "wheelDiameter",
                open: "both",
                source: "Leg tubing fits above the axle.",
              },
              depth: {
                ...span,
                minimum: "wheelDiameter",
                source: "The footprint extends behind the front wheels.",
              },
              wheelWidth: span,
            },
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes,
                WALKER_BANDS,
                MOBILITY_AID_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: model,
                      options: {
                        adult: {
                          figures: MOBILITY_AID_MODELS.walker.adult,
                          bands: { height: WALKER_HANDLE_HEIGHTS.adult },
                        },
                        junior: {
                          figures: MOBILITY_AID_MODELS.walker.junior,
                          bands: { height: WALKER_HANDLE_HEIGHTS.junior },
                        },
                      },
                    },
                  },
                  fixes: ["height", "mass"],
                },
              ),
            },
          },
          infusionStand: {
            choices: {
              sizes: specimenChoice<Dimension>(
                sizes,
                INFUSION_STAND_BANDS,
                MOBILITY_AID_UNITS,
              ),
            },
          },
        },
      },
    },
  };
}

type Dimension = AutoMovieArchetypeMobilityAid.Dimension;
