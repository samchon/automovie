import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { DRINKWARE_MODELS } from "./DRINKWARE_MODELS";
import { DRINKWARE_UNITS } from "./DRINKWARE_UNITS";
import { drinkwareSizes } from "./drinkwareSizes";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;

/** The read models by kind; most kinds have none. */
const LISTED: Readonly<
  Partial<Record<AutoMovieArchetypeDrinkware.Kind, Readonly<Record<string, AutoMovieArchetypeDrinkware.Figures>>>>
> = DRINKWARE_MODELS;

const share = (
  source: string,
  open?: "minimum" | "both",
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  unit: "",
  minimum: 0,
  maximum: 1,
  ...(open === undefined ? {} : { open }),
  source,
});

/** What the parts of a vessel need of one another; one without a size skips it. */
const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { diameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the body diameter.",
  },
  {
    terms: { floorDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the floor's diameter.",
  },
  {
    terms: { rimDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the rim's diameter.",
  },
  {
    terms: { neckDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Bottle neck walls must fit inside the neck diameter.",
  },
  {
    terms: { diameter: 1, floorDiameter: -1 },
    minimum: 0,
    reason: "The hand closes round the diameter, and the floor is no wider.",
  },
  {
    terms: { diameter: 1, rimDiameter: -1 },
    minimum: 0,
    reason: "The hand closes round the diameter, and the rim is no wider.",
  },
  {
    terms: { diameter: 1, neckDiameter: -1 },
    minimum: 0,
    reason: "A bottle's shoulder closes to its neck.",
  },
  {
    terms: { height: 1, wall: -2 },
    minimum: 0,
    reason: "The wall stands on the floor.",
  },
  {
    terms: { neckHeight: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Bottle neck and wall thickness must fit inside the total height.",
  },
  {
    terms: { wall: 1, stemLength: -1 },
    maximum: 0,
    reason: "Wine glass foot thickness must fit inside the stem length.",
  },
  {
    terms: { stemLength: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Wine glass stem and bowl floor must fit inside the total height.",
  },
  {
    terms: { floorDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The bowl's floor lies on its stem.",
  },
  {
    terms: { baseDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The foot is wider than its stem.",
  },
  {
    terms: { stemLength: 1, neckHeight: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "The body stands between its stem and its neck.",
  },
  {
    terms: { height: 1, wall: -2, handleLoop: -1, handleDiameter: -1 },
    minimum: 0,
    reason: "Both ends of the handle's loop meet the wall.",
  },
];

/** The sizes a law, a model or a limit of their own settles. */
const SETTLED: readonly Dimension[] = [
  "mass",
  "fullContents",
  "fill",
  "level",
  "belly",
];

/**
 * The dimensions of the drinkware family, the parts they belong to and the read
 * models of a named vessel.
 *
 * @param reference What a named vessel measures where its author says nothing.
 * @param filled Whether the vessel contains a drink.
 */
export function drawDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  form: AutoMovieArchetypeDrinkware.IForm,
  reference: Readonly<Partial<Record<Dimension, number>>>,
  filled: boolean,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const own = drinkwareSizes(form);
  const models: Readonly<
    Record<string, AutoMovieArchetypeDrinkware.Figures>
  > | undefined =
    params.kind === undefined ? undefined : LISTED[params.kind];
  const measured = models === undefined ? [] : MEASURED;
  // An upright wall is as wide at its floor and its rim as the body.
  const upright = (["floorDiameter", "rimDiameter"] as const).filter(
    (size) => form.outline === "straight" && params[size] === undefined,
  );
  const { level: _statedLevel, ...fixedParams } = params;
  const omitLevel: boolean = !filled && params.fill === 0;
  return withReference<Dimension>(
    {
      family: "drinkware",
      units: DRINKWARE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: omitLevel ? fixedParams : params,
      laws: {
        ...Object.fromEntries(
          upright.map((size) => [
            size,
            scaled<Dimension>(1, quantity<Dimension>("diameter")),
          ]),
        ),
        ...(filled && params.level === undefined
          ? { level: scaled<Dimension>(form.full, quantity<Dimension>("fill")) }
          : {}),
      },
      limits: {
        ...authoredLimits<Dimension>(DRINKWARE_UNITS, {
          ...Object.fromEntries(
            own
              .filter(
                (size) =>
                  !SETTLED.includes(size) &&
                  !measured.includes(size) &&
                  !upright.some((open) => open === size),
              )
              .map((size) => [size, `The vessel has a ${size}.`]),
          ),
          ...(models === undefined ? { mass: "Weigh the empty vessel." } : {}),
          ...(!filled && params.fullContents === undefined
            ? {}
            : { fullContents: "Weigh a full charge." }),
        }),
        ...(params.fill === undefined
          ? {}
          : { fill: share("a share of the capacity, from empty to full") }),
        ...(own.includes("belly")
          ? {
              belly: share(
                "The body is widest between its floor and its upper end.",
                "both",
              ),
            }
          : {}),
      },
      constraints: FITS,
      choices: {
        parts: foreignSizes<Dimension>(DRINKWARE_UNITS, own),
        ...(models === undefined
          ? {}
          : {
              model: modelChoice<Dimension>(
                params.model,
                models,
                DRINKWARE_UNITS,
                {
                  height: "Measure the vessel's height.",
                  diameter: "Measure the vessel's body.",
                  mass: "Weigh the empty vessel.",
                },
              ),
            }),
        contents: {
          value: !filled ? "empty" : "drink",
          options: {
            empty: {},
            drink: {
              limits: {
                level: share("The drink stands inside the body.", "minimum"),
              },
            },
          },
        },
      },
    },
    reference,
  );
}

/** What a read model measures. */
const MEASURED: readonly Dimension[] = ["height", "diameter", "mass"];
