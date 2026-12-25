import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { SKI_BANDS } from "./SKI_BANDS";
import { SKI_LENGTHS } from "./SKI_LENGTHS";
import { SKI_REFERENCE } from "./SKI_REFERENCE";
import { SKI_UNITS } from "./SKI_UNITS";
import { declareSki } from "./declareSki";

/** Declare an alpine ski. */
export function createSkiArchetype(
  params: AutoMovieArchetypeSki.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSki.Affordance, Dimension> {
  const weighed: boolean = params.mass !== undefined;
  return declareSki(
    withReference<Dimension>(
      {
        family: "ski",
        units: SKI_UNITS,
        seed,
        fixed: params,
        bands: SKI_BANDS,
        limits: {
          ...(weighed
            ? { mass: authoredLimit("kg", "The ski has a weight.") }
            : {}),
          ...(params.flex === undefined
            ? {}
            : { flex: authoredLimit("m", "The ski gives under its skier.") }),
          stance: {
            required: true,
            minimum: null,
            maximum: null,
            unit: "m",
            source: "The boot stands behind the ski's middle or ahead of it.",
          },
          heelLift: angleLimit(1, 90, "The heel piece tips back off the boot."),
        },
        // The whole weight or the weight of each metre; the other one follows.
        laws: weighed
          ? {
              linearMass: {
                operator: "/",
                left: { dimension: "mass" },
                right: { dimension: "length" },
              },
            }
          : {
              mass: {
                operator: "*",
                left: { dimension: "length" },
                right: { dimension: "linearMass" },
              },
            },
        constraints: [
          // These rows keep the binding on the flat middle, since the
          // ski's hull bridges its tip and its tail.
          {
            terms: { length: 0.5, tipLength: -1, stance: 1, soleLength: -0.5, bindingLength: -1 },
            minimum: 0,
            reason: "The binding stands behind the turned-up tip.",
          },
          {
            terms: { length: 0.5, tailLength: -1, stance: -1, soleLength: -0.5, bindingLength: -1 },
            minimum: 0,
            reason: "The binding stands ahead of the turned-up tail.",
          },
        ],
        choices: {
          size: modelChoice<Dimension>(params.size, SKI_LENGTHS, SKI_UNITS, {
            length: "The author's ski has a length.",
          }),
        },
      },
      weighed ? { ...SKI_REFERENCE, linearMass: undefined } : SKI_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeSki.Dimension;
