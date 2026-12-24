import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { openLaws } from "../authored-measures/openLaws";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { BOAT_BANDS } from "./BOAT_BANDS";
import { BOAT_LAWS } from "./BOAT_LAWS";
import { BOAT_MODELS } from "./BOAT_MODELS";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { BOAT_REFERENCE } from "./BOAT_REFERENCE";
import { declareBoat } from "./declareBoat";
import { listBoatConstraints } from "./listBoatConstraints";

type Dimension = AutoMovieArchetypeBoat.Dimension;
type Option = IAutoMovieModelOption<Dimension>;
type Choices = Readonly<Record<string, IAutoMovieModelChoice<Dimension>>>;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** A read rowboat's hull; a dimension its designer leaves out is measured. */
const ROWBOAT: readonly Dimension[] = ["length", "beam", "depth", "draft", "mass"];

/** An own canoe's hull; its draft and seats are the kind's. */
const CANOE: readonly Dimension[] = ["length", "beam", "depth", "endHeight", "mass"];

/** A blade for an own rowboat until stated: Fyne Boat Kits' standard oar's. */
const BLADE = { bladeLength: 0.6, bladeWidth: 0.115 } as const;

/** A rowboat with its oars, a tandem canoe or a Navy pulling boat. */
export function createBoatArchetype(
  params: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoat.Affordance, Dimension> {
  const { kind } = params;
  const thwarts: number = params.thwarts ?? BOAT_RECIPE_LAUNCH.thwarts;
  const oars: "fitted" | "none" = params.oars ?? "fitted";
  const oared: Choices = {
    oars: { value: oars, options: { fitted: {}, none: {} } },
  };
  return declareBoat({
    kind,
    thwarts,
    oared: kind !== "canoe" && oars === "fitted",
    location: params.location,
    id: params.id,
    draw: {
      family: "boat",
      units: BOAT_RECIPE_UNITS,
      seed,
      fixed: params,
      constraints: listBoatConstraints(kind, thwarts),
      choices: {
        kind: {
          value: kind,
          options: {
            rowboat: {
              ...form("rowboat", params),
              choices: {
                model: { value: params.model, options: listRowboats(params) },
                ...oared,
                ...lacking("layup", params.layup),
                ...lacking("thwarts", params.thwarts),
              },
            },
            canoe: {
              ...form("canoe", params),
              choices: {
                model: { value: params.model, options: listCanoes(params) },
                ...lacking("oars", params.oars),
                ...lacking("thwarts", params.thwarts),
              },
            },
            launch: {
              ...form("launch", params),
              choices: {
                thwarts: {
                  value: `${thwarts}`,
                  options: Object.fromEntries(
                    [1, 2, 3, 4, 5, 6, 7, 8].map((count) => [`${count}`, {}]),
                  ),
                },
                ...oared,
                ...lacking("model", params.model),
                ...lacking("layup", params.layup),
              },
            },
          },
        },
      },
    },
  });
}

/** A kind's published ranges, authored sizes and the laws of those left open. */
function form(
  kind: AutoMovieArchetypeBoat.Kind,
  params: AutoMovieArchetypeBoat.IParams,
): Option {
  const { bands, limits } = statedOrPublished<Dimension>(
    BOAT_BANDS[kind],
    BOAT_RECIPE_UNITS,
    params,
  );
  const authored: Limits = { ...limits };
  const fixed: Partial<Record<Dimension, number>> = {};
  for (const [key, size] of Object.entries(BOAT_REFERENCE[kind]) as [Dimension, number][]) {
    // The two locks may stand level.
    authored[key] =
      key === "lockStep"
        ? { minimum: 0, maximum: null, unit: "m", source: "One lock may stand over the other." }
        : authoredLimit<Dimension>(BOAT_RECIPE_UNITS[key], `The boat has a ${key}.`);
    if (params[key] === undefined) fixed[key] = size;
  }
  for (const key of Object.keys(BOAT_LAWS[kind]) as Dimension[])
    if (params[key] !== undefined)
      authored[key] = authoredLimit<Dimension>(BOAT_RECIPE_UNITS[key], `The boat has a ${key}.`);
  return {
    bands,
    limits: authored,
    fixed,
    laws: openLaws<Dimension>(params, BOAT_LAWS[kind]),
  };
}

/** The read rowboats, or the author's own hull when it is asked for. */
function listRowboats(params: AutoMovieArchetypeBoat.IParams): Record<string, Option> {
  if (params.model === "specimen")
    return {
      specimen: {
        limits: required([...ROWBOAT, "bladeLength", "bladeWidth"]),
        fixed: {
          bladeLength: params.bladeLength ?? BLADE.bladeLength,
          bladeWidth: params.bladeWidth ?? BLADE.bladeWidth,
        },
      },
    };
  return Object.fromEntries(
    Object.entries(BOAT_MODELS.rowboat).map(([hull, figures]) => [
      hull,
      {
        figures,
        fixed: params.measurements?.[hull as AutoMovieArchetypeBoat.Model],
        limits: required(ROWBOAT.filter((key) => figures[key] === undefined)),
      },
    ]),
  );
}

/** The read canoes with their layups, or the author's own hull. */
function listCanoes(params: AutoMovieArchetypeBoat.IParams): Record<string, Option> {
  if (params.model === "specimen")
    return {
      specimen: { limits: required(CANOE), choices: lacking("layup", params.layup) },
    };
  return Object.fromEntries(
    Object.entries(BOAT_MODELS.canoe).map(([hull, { layups, ...figures }]) => [
      hull,
      {
        figures,
        fixed: params.measurements?.[hull as AutoMovieArchetypeBoat.Model],
        choices: {
          layup: {
            value: params.layup,
            options: Object.fromEntries(
              Object.entries(layups).map(([layup, mass]) => [layup, { figures: { mass } }]),
            ),
          },
        },
      },
    ]),
  );
}

/** The limits of the sizes that a hull's author measures. */
function required(dimensions: readonly Dimension[]): Limits {
  return Object.fromEntries(
    dimensions.map((key) => [
      key,
      authoredLimit<Dimension>(
        BOAT_RECIPE_UNITS[key],
        `Measure the hull's ${key}; its designer publishes none.`,
      ),
    ]),
  );
}

/** Report a stated choice that a kind does not offer. */
function lacking(axis: string, value: string | number | undefined): Choices {
  return value === undefined ? {} : { [axis]: { value: `${value}`, options: {} } };
}
