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

/** Rows that divide a lamp's height, its shade's width and its mass. */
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

/** The wires that carry a standing lamp's shade. */
const SPOKES: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  spoke: within("post", "The shade's wires are thinner than the stem."),
};

/**
 * The rows of each kind that divide one of its own lengths or a wall's width.
 * What must keep clear of another part stands in the kind's relations.
 */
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
      terms: { overall: 1, fount: -1, height: -1, tube: -1, lift: -2 },
      minimum: 0,
      reason: "The lifted cap stays in the ring of the air tubes.",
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

/** An author's farthest swing of a pendant. */
const SWING: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "degrees",
  minimum: 0,
  maximum: 90,
  open: "both",
  source: "The lamp swings below the ceiling it hangs from.",
};

/**
 * How far below the hook a swing leaves the shade's upper end, and how far it
 * lifts the shade's rim across it.
 */
const SWAY: NonNullable<IAutoMovieModelDraw<Dimension>["laws"]> = {
  swayRest: { operator: "-", left: 90, right: { dimension: "sway" } },
  swayDrop: { type: "projection", length: "cord", angle: "sway" },
  swayRise: { type: "projection", length: "shade", angle: "swayRest" },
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
  // A pendant whose author states no swing swings up to the ceiling.
  const swung: boolean = kind === "pendant" && params.sway !== undefined;
  const product = (
    name: AutoMovieArchetypeLight.Kind,
    limits: IAutoMovieModelOption<Dimension>["limits"] = {},
  ): IAutoMovieModelOption<Dimension> => ({
    limits,
    choices: {
      size: specimenChoice<Dimension>(
        size,
        LIGHT_BANDS[name],
        LIGHT_UNITS,
      ),
    },
  });
  return {
    family: "light",
    units: LIGHT_UNITS,
    seed,
    fixed,
    laws: swung ? SWAY : undefined,
    constraints: swung
      ? [
          ...FITS[kind],
          {
            // The rim stands half the shade's width out from the cord.
            terms: { swayDrop: 2, swayRise: -1 },
            minimum: 0,
            reason: "The farthest swing leaves the shade under the ceiling.",
          },
        ]
      : FITS[kind],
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
              headDiameter: positiveMetres,
              headLength: within(
                "length",
                "The burning head leaves a positive gripped shaft length.",
              ),
              mass: positiveMass,
            },
          },
          pendant: product("pendant", {
            mass: positiveMass,
            ...(swung ? { sway: SWING } : {}),
          }),
          tableLamp: product("tableLamp", { mass: positiveMass, ...SPOKES }),
          floorLamp: product("floorLamp", SPOKES),
          lantern: product("lantern", {
            tube: positiveMetres,
            lift: positiveMetres,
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
