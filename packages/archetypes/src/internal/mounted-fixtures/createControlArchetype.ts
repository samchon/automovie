import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_LEVERS } from "./CONTROL_LEVERS";
import { CONTROL_UNITS } from "./CONTROL_UNITS";
import { declareControl } from "./declareControl";

type Dimension = AutoMovieArchetypeControl.Dimension;

/** Declare a ball lever or a selector dial. */
export function createControlArchetype(
  params: AutoMovieArchetypeControl.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  return declareControl(params.kind, params.location, params.id, {
    family: "control",
    units: CONTROL_UNITS,
    seed,
    fixed,
    bands: CONTROL_BANDS,
    choices: {
      kind: {
        value: params.kind,
        options: {
          lever: {
            choices: {
              lever: {
                value: params.lever ?? (seed === undefined ? "63" : undefined),
                options: Object.fromEntries(
                  Object.entries(CONTROL_LEVERS).map(([lever, figures]) => [
                    lever,
                    { figures },
                  ]),
                ),
              },
            },
          },
          dial:
            params.lever !== undefined
              ? { choices: { lever: { value: params.lever, options: {} } } }
              : {},
        },
      },
    },
  });
}
