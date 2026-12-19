import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "./BOAT_BANDS";
import { BOAT_MODELS } from "./BOAT_MODELS";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { declareBoat } from "./declareBoat";

/** The axes a boat is chosen on. */
interface IChoices {
  kind: AutoMovieArchetypeBoat.Kind;
  model?: AutoMovieArchetypeBoat.Model;
  layup?: AutoMovieArchetypeBoat.Layup;
}

/** A rowboat with its oars, a tandem canoe or a Navy pulling boat. */
export function createBoatArchetype(
  params: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBoat.Affordance,
  AutoMovieArchetypeBoat.Dimension
> {
  const rowboats = Object.entries(BOAT_MODELS.rowboat).map(
    ([hull, figures]) => [hull, { figures }],
  );
  const canoes = Object.entries(BOAT_MODELS.canoe).map(
    ([hull, { layups, ...figures }]) => {
      const options = Object.entries(layups).map(([layup, mass]) => [
        layup,
        { figures: { mass } },
      ]);
      return [
        hull,
        {
          figures,
          choices: {
            layup: { value: params.layup, options: Object.fromEntries(options) },
          },
        },
      ];
    },
  );
  // Only a canoe hull is laid up: elsewhere the choice is declared empty, so the
  // compiler refuses a stated layup.
  const unlaid = { layup: { value: params.layup, options: {} } };
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBoat.Dimension,
    IChoices
  >({
    family: "boat",
    units: BOAT_RECIPE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          rowboat: {
            bands: BOAT_BANDS.rowboat,
            choices: {
              model: {
                value: params.model,
                options: Object.fromEntries(rowboats),
              },
              ...unlaid,
            },
          },
          canoe: {
            bands: BOAT_BANDS.canoe,
            choices: {
              model: {
                value: params.model,
                options: Object.fromEntries(canoes),
              },
            },
          },
          // A saved launch's model is passed over: it has always been drawn
          // from its bands.
          launch: { bands: BOAT_BANDS.launch, choices: unlaid },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBoat(dimensions.value, params.id));
}
