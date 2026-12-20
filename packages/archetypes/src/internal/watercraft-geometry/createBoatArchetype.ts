import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "./BOAT_BANDS";
import { BOAT_MODELS } from "./BOAT_MODELS";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { declareBoat } from "./declareBoat";

type Dimension = AutoMovieArchetypeBoat.Dimension;
type Model = AutoMovieArchetypeBoat.Model;

/** The axes a boat is chosen on. */
interface IChoices {
  kind: AutoMovieArchetypeBoat.Kind;
  model?: Model;
  layup?: AutoMovieArchetypeBoat.Layup;
}

const DRAFT_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "m",
  source:
    "Measure the Glen-L 17 ft Whitehall hull draft below the waterline in metres; the designer's page publishes none.",
};

/** A rowboat with its oars, a tandem canoe or a Navy pulling boat. */
export function createBoatArchetype(
  params: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoat.Affordance, Dimension> {
  const measurements: Readonly<
    Partial<Record<Model, Readonly<Partial<Record<Dimension, number>>>>>
  > = params.measurements ?? {};
  const rowboats: [string, IAutoMovieModelOption<Dimension>][] = Object.entries(
    BOAT_MODELS.rowboat,
  ).map(([hull, figures]) => [
    hull,
    {
      figures,
      fixed: measurements[hull as Model],
      ...(hull === "whitehall17" ? { limits: { draft: DRAFT_LIMIT } } : {}),
    },
  ]);
  const canoes: [string, IAutoMovieModelOption<Dimension>][] = Object.entries(
    BOAT_MODELS.canoe,
  ).map(([hull, { layups, ...figures }]) => {
    const layupEntries = Object.entries(layups);
    const options = layupEntries.map(([layup, mass]) => [
      layup,
      { figures: { mass } },
    ]);
    return [
      hull,
      {
        figures,
        fixed: measurements[hull as Model],
        choices: {
          layup: {
            value:
              params.layup ??
              (seed === undefined ? layupEntries[0]?.[0] : undefined),
            options: Object.fromEntries(options),
          },
        },
      },
    ];
  });
  // Only a canoe hull is laid up: refuse a stated layup on other kinds without
  // failing an omitted layup.
  const unlaid =
    params.layup === undefined
      ? {}
      : { layup: { value: params.layup, options: {} } };
  const draw: IAutoMovieModelDraw<Dimension, IChoices> = {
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
                value:
                  params.model ??
                  (seed === undefined ? "thamesSkiff" : undefined),
                options: Object.fromEntries(rowboats),
              },
              ...unlaid,
            },
          },
          canoe: {
            bands: BOAT_BANDS.canoe,
            choices: {
              model: {
                value:
                  params.model ??
                  (seed === undefined ? "prospector16" : undefined),
                options: Object.fromEntries(canoes),
              },
            },
          },
          // A saved launch's model is passed over: it has always been drawn
          // from its bands.
          launch: {
            bands: BOAT_BANDS.launch,
            ...(params.layup === undefined ? {} : { choices: unlaid }),
          },
        },
      },
    },
  };
  return declareBoat(params.kind, draw, params.location, params.id);
}
