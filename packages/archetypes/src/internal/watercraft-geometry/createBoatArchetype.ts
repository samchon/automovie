import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { BOAT_BANDS } from "./BOAT_BANDS";
import { BOAT_BLADE_BANDS } from "./BOAT_BLADE_BANDS";
import { BOAT_COLORS } from "./BOAT_COLORS";
import { BOAT_FORMS } from "./BOAT_FORMS";
import { BOAT_LAWS } from "./BOAT_LAWS";
import { BOAT_MODELS } from "./BOAT_MODELS";
import { BOAT_RECIPE_LAUNCH } from "./BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import type { IBoatForm } from "./IBoatForm";
import { boatFittings } from "./boatFittings";
import { declareBoat } from "./declareBoat";
import { listBoatConstraints } from "./listBoatConstraints";
import { referBoat } from "./referBoat";

type Dimension = AutoMovieArchetypeBoat.Dimension;
type Option = IAutoMovieModelOption<Dimension>;
type Choices = Readonly<Record<string, IAutoMovieModelChoice<Dimension>>>;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** What a part's size may be where it is more than "above zero". */
const SPECIAL: Limits = {
  // The two locks may stand level.
  lockStep: { minimum: 0, maximum: null, unit: "m", source: "One lock may stand over the other." },
  thwarts: countLimit<Dimension>(1, "The crew sits on thwarts.", MOST_COPIES),
};

/** What each published kind is called. */
const NAMES: Readonly<Record<keyof typeof BOAT_FORMS, string>> = {
  rowboat: "rowboat",
  canoe: "canoe",
  launch: "pulling boat",
};

/** An open boat with the seats of its crew and, where they row, its oars. */
export function createBoatArchetype(
  { detail, ...params }: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoat.Affordance, Dimension> {
  const form: IBoatForm = params.kind === "own"
    ? params.form
    : BOAT_FORMS[params.kind];
  const thwarts = params.thwarts ?? BOAT_RECIPE_LAUNCH.thwarts;
  const oared = form.rowing !== "paddles" && params.oars !== "none";
  return declareBoat({
    detail,
    form,
    name:
      params.kind === "own"
        ? (params.name ?? "boat")
        : NAMES[params.kind],
    thwarts,
    oared,
    colors: { ...BOAT_COLORS, ...params.colors },
    location: params.location,
    id: params.id,
    draw: {
      family: "boat",
      units: BOAT_RECIPE_UNITS,
      seed,
      fixed: boatFittings<number>(params, form.rowing, oared),
      constraints: listBoatConstraints(form, thwarts, oared),
      choices: {
        kind: {
          value: params.kind,
          options: {
            rowboat: optionOf(BOAT_FORMS.rowboat, BOAT_BANDS.rowboat, params, {
              model: rowboats(params),
              ...lacking("layup", params.layup),
            }),
            canoe: optionOf(BOAT_FORMS.canoe, BOAT_BANDS.canoe, params, {
              model: canoes(params),
            }),
            launch: optionOf(BOAT_FORMS.launch, BOAT_BANDS.launch, params, {
              ...lacking("model", params.model),
              ...lacking("layup", params.layup),
            }),
            ...(params.kind === "own"
              ? {
                  own: optionOf(
                    form,
                    form.rowing === "sculls" ? BOAT_BLADE_BANDS : {},
                    params,
                    { ...lacking("model", params.model), ...lacking("layup", params.layup) },
                  ),
                }
              : {}),
          },
        },
      },
    },
  });
}

/** A form's sizes: published, estimated or following the hull, and its author's for the rest. */
function optionOf(
  form: IBoatForm,
  bands: Option["bands"],
  params: AutoMovieArchetypeBoat.IParams,
  choices: Choices,
): Option {
  const fitted = form.rowing !== "paddles" && params.oars !== "none";
  const reference = boatFittings(referBoat(form), form.rowing, fitted);
  const laws = boatFittings(BOAT_LAWS[form.rowing], form.rowing, fitted);
  const sizes = new Set<Dimension>([
    "length",
    "beam",
    "depth",
    "draft",
    "mass",
    "parallel",
    ...(form.stern === "sharp" ? (["endHeight"] as const) : []),
    ...(form.rowing === "paddles" ? (["seatHeight"] as const) : []),
    ...(fitted ? (["bladeLength", "bladeWidth"] as const) : []),
    ...(Object.keys(reference) as Dimension[]),
    ...(Object.keys(laws) as Dimension[]),
  ]);
  return {
    bands: boatFittings(bands ?? {}, form.rowing, fitted),
    fixed: Object.fromEntries(
      Object.entries(reference).filter(([key]) => params[key as Dimension] === undefined),
    ),
    limits: Object.fromEntries(
      [...sizes].map((key) => [
        key,
        SPECIAL[key] ?? authoredLimit<Dimension>(BOAT_RECIPE_UNITS[key], `Measure the boat's ${key}.`),
      ]),
    ),
    laws,
    choices: {
      ...choices,
      ...(form.rowing === "paddles"
        ? lacking("oars", params.oars)
        : { oars: { value: params.oars ?? "fitted", options: { fitted: {}, none: {} } } }),
    },
  };
}

/** The read hulls with their author's measurements, and the author's own hull. */
function hulls(
  models: Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>,
  params: AutoMovieArchetypeBoat.IParams,
  beside: Readonly<Record<string, Choices>> = {},
): IAutoMovieModelChoice<Dimension> {
  return modelChoice<Dimension>(
    params.model,
    models,
    BOAT_RECIPE_UNITS,
    {},
    Object.fromEntries(
      Object.keys(models).map((hull) => [
        hull,
        {
          fixed: params.measurements?.[hull as AutoMovieArchetypeBoat.Model],
          ...(beside[hull] === undefined ? {} : { choices: beside[hull] }),
        },
      ]),
    ),
  );
}

/** The read rowboats; their standard blades are already supplied by `BOAT_BANDS.rowboat`. */
function rowboats(
  params: AutoMovieArchetypeBoat.IParams,
): IAutoMovieModelChoice<Dimension> {
  return hulls(
    Object.fromEntries(
      Object.entries(BOAT_MODELS.rowboat).map(
        ([hull, { bladeLength: _l, bladeWidth: _w, ...figures }]) => [
          hull,
          figures,
        ],
      ),
    ),
    params,
  );
}

/** The read canoes, each with the layups that give its mass. */
function canoes(
  params: AutoMovieArchetypeBoat.IParams,
): IAutoMovieModelChoice<Dimension> {
  const rows = Object.entries(BOAT_MODELS.canoe);
  return hulls(
    Object.fromEntries(
      rows.map(([hull, { layups: _, ...figures }]) => [hull, figures]),
    ),
    params,
    Object.fromEntries(
      rows.map(([hull, { layups }]): [string, Choices] => [
        hull,
        {
          layup: {
            value: params.layup,
            options: Object.fromEntries(
              Object.entries(layups).map(([layup, mass]) => [
                layup,
                { figures: { mass } },
              ]),
            ),
          },
        },
      ]),
    ),
  );
}

/** Report a stated choice that a form does not offer. */
function lacking(axis: string, value: string | undefined): Choices {
  return value === undefined ? {} : { [axis]: { value, options: {} } };
}
