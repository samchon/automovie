import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { CONTROL_BANDS } from "./CONTROL_BANDS";
import { CONTROL_LEVERS } from "./CONTROL_LEVERS";
import { CONTROL_UNITS } from "./CONTROL_UNITS";
import type { IControlChoices } from "./IControlChoices";
import { declareControl } from "./declareControl";

/** Draw and compile a ball lever or a selector dial. */
export function createControlArchetype(
  params: AutoMovieArchetypeControl.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeControl.Affordance,
  AutoMovieArchetypeControl.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeControl.Dimension,
    IControlChoices
  >({
    family: "control",
    units: CONTROL_UNITS,
    seed,
    fixed: params,
    bands: CONTROL_BANDS,
    choices: {
      kind: {
        value: params.kind,
        options: {
          lever: {
            choices: {
              lever: {
                value: params.lever,
                options: Object.fromEntries(
                  Object.entries(CONTROL_LEVERS).map(([lever, figures]) => [
                    lever,
                    { figures },
                  ]),
                ),
              },
            },
          },
          dial: { choices: { lever: { value: params.lever, options: {} } } },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareControl(dimensions.value, params.id),
  );
}
