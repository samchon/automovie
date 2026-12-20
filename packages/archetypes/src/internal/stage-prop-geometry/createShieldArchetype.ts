import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { SHIELD_MODELS } from "./SHIELD_MODELS";
import { SHIELD_UNITS } from "./SHIELD_UNITS";
import { declareShield } from "./declareShield";

type Dimension = AutoMovieArchetypeShield.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a catalogued buckler, a round shield or a strapped one. */
export function createShieldArchetype(
  params: AutoMovieArchetypeShield.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShield.Affordance, Dimension> {
  const bucklers = SHIELD_MODELS.buckler!;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareShield(params, {
    family: "shield",
    units: SHIELD_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          buckler: {
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "a315" : undefined),
                options: {
                  a315: { figures: bucklers.a315 },
                  a316: { figures: bucklers.a316 },
                },
              },
            },
          },
          round: {
            limits: {
              diameter: positiveLimit(
                "m",
                "Author-supplied round shield diameter",
              ),
              mass: positiveLimit("kg", "Author-supplied round shield mass"),
            },
          },
          strapped: {
            limits: {
              diameter: positiveLimit(
                "m",
                "Author-supplied strapped shield diameter",
              ),
              mass: positiveLimit("kg", "Author-supplied strapped shield mass"),
            },
          },
        },
      },
    },
  });
}
