import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";

type Dimension = AutoMovieArchetypeLight.Dimension;

const positiveMetres: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Measured linear dimension of the practical light.",
};

const positiveMass: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "kg",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Measured total mass of the practical light.",
};

/** A length between zero and another one, neither included. */
const within = (
  maximum: Dimension,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  unit: "m",
  minimum: 0,
  maximum,
  open: "both",
  source,
});

const STANDING: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { overall: 1, stem: -1 },
    minimum: 0,
    reason: "The stem ends below the shade's upper rim.",
  },
  {
    terms: { stem: 1, overall: -1, height: 1 },
    minimum: 0,
    reason: "The stem reaches into the shade, which its spokes carry.",
  },
  {
    terms: { overall: 1, height: -1, plate: -1 },
    minimum: 0,
    reason: "The shade hangs above the base plate.",
  },
  {
    terms: { shade: 1, wall: -2, post: -1 },
    minimum: 0,
    reason: "The stem stands inside the hollow shade.",
  },
  {
    terms: { base: 1, post: -1 },
    minimum: 0,
    reason: "The stem stands on the base plate.",
  },
  {
    terms: { mass: 1, shadeMass: -1 },
    minimum: 0,
    reason: "The shade is a part of the lamp's mass.",
  },
];

/** The fits of each kind between its own dimensions. */
const FITS: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    readonly IAutoMovieModelConstraint<Dimension>[]
  >
> = {
  candle: [],
  fireTorch: [],
  pendant: [
    {
      terms: { shade: 1, wall: -2, wire: -1 },
      minimum: 0,
      reason: "The cord enters a hollow shade.",
    },
    {
      terms: { height: 1, wall: -1 },
      minimum: 0,
      reason: "The shade is deeper than its closed top.",
    },
  ],
  tableLamp: STANDING,
  floorLamp: STANDING,
  lantern: [
    {
      terms: { overall: 1, fount: -1, height: -1 },
      minimum: 0,
      reason: "The fount and globe fit within the overall lantern height.",
    },
    {
      terms: { bail: 1, overall: -1, wire: -1 },
      minimum: 0,
      reason: "The raised bail passes over the cap.",
    },
    {
      terms: { base: 1, shade: -1, wire: -1 },
      minimum: 0,
      reason: "The bail's sides pass beside the globe.",
    },
    {
      terms: { base: 1, crown: -1, wire: -1 },
      minimum: 0,
      reason: "The bail's sides pass beside the cap.",
    },
    {
      terms: { shade: 1, wall: -2 },
      minimum: 0,
      reason: "The globe is hollow at its foot.",
    },
    {
      terms: { crown: 1, wall: -2 },
      minimum: 0,
      reason: "The globe is hollow at its top.",
    },
  ],
};

/** The dimensions and required authored limits of a practical light. */
export function drawLight(
  kind: AutoMovieArchetypeLight.Kind,
  params: Readonly<Partial<Record<Dimension, number>>> & {
    readonly size?: AutoMovieArchetypeLight.Size;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { size, ...fixed } = params;
  const product = (
    name: AutoMovieArchetypeLight.Kind,
    limits: IAutoMovieModelOption<Dimension>["limits"] = {},
    specimen?: Readonly<
      Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
    >,
  ): IAutoMovieModelOption<Dimension> => ({
    limits,
    choices: {
      size: specimenChoice<Dimension>(
        size,
        LIGHT_BANDS[name],
        LIGHT_UNITS,
        specimen,
      ),
    },
  });
  return {
    family: "light",
    units: LIGHT_UNITS,
    seed,
    fixed,
    constraints: FITS[kind],
    choices: {
      kind: {
        value: kind,
        options: {
          candle: {
            limits: {
              length: positiveMetres,
              diameter: positiveMetres,
              wick: within("length", "The wick stands on wax."),
              wire: within("diameter", "The wick is thinner than the wax."),
              mass: positiveMass,
            },
          },
          fireTorch: {
            limits: {
              length: positiveMetres,
              diameter: positiveMetres,
              headDiameter: within(
                "length",
                "The burning head leaves a positive gripped shaft length.",
              ),
              mass: positiveMass,
            },
          },
          pendant: product(
            "pendant",
            { mass: positiveMass },
            {
              sway: {
                required: true,
                unit: "degrees",
                minimum: 0,
                maximum: 90,
                open: "both",
                source: "The lamp swings below the ceiling it hangs from.",
              },
            },
          ),
          tableLamp: product("tableLamp", { mass: positiveMass }),
          floorLamp: product("floorLamp"),
          lantern: product("lantern", {
            fount: within(
              "overall",
              "Fount height fits beneath the lantern globe and cap.",
            ),
            wire: within(
              "bail",
              "Bail wire diameter fits within the raised bail height.",
            ),
          }),
        },
      },
    },
  };
}
