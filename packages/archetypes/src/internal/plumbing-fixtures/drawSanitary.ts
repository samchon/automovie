import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { noted } from "../authored-measures/noted";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { SANITARY_ADA } from "./SANITARY_ADA";
import { SANITARY_BANDS } from "./SANITARY_BANDS";
import { SANITARY_UNITS } from "./SANITARY_UNITS";

/** The dimensions of a plumbed fixture, a published one or a measured one. */
export function drawSanitary(
  kind: AutoMovieArchetypeSanitary.Kind,
  params: Readonly<Partial<Record<Dimension, number>>> & {
    source?: "published" | "specimen";
    id?: string;
    location?: unknown;
    colors?: unknown;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const {
    source,
    id: _id,
    location: _location,
    colors: _colors,
    ...fixed
  } = params;
  const stall = specimenChoice<Dimension>(
    source,
    SANITARY_BANDS.shower,
    SANITARY_UNITS,
  );
  return {
    family: "sanitary",
    units: SANITARY_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          washbasin: {
            limits: {
              ...authored("washbasin", [
                "mass",
                "rim",
                "floorThickness",
                "tapDiameter",
                "leverWidth",
                "leverHeight",
                "leverDepth",
                "leverTurn",
                "leverLift",
              ]),
              spoutDiameter: {
                ...authoredLimit("m", "The spout is no thicker than the mixer."),
                maximum: "tapDiameter",
              },
            },
            laws: { deck: DECK },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                SANITARY_BANDS.washbasin,
                SANITARY_UNITS,
              ),
            },
          },
          kitchenSink: {
            limits: {
              ...authored("kitchenSink", [
                "mass",
                "floorThickness",
                "worktop",
                "panel",
                "knee",
                "tapDiameter",
                "leverWidth",
                "leverHeight",
                "leverDepth",
                "leverTurn",
                "leverLift",
              ]),
              spoutDiameter: {
                ...authoredLimit("m", "The spout is no thicker than the mixer."),
                maximum: "tapDiameter",
              },
            },
            laws: { deck: DECK },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                SANITARY_BANDS.kitchenSink,
                SANITARY_UNITS,
              ),
            },
          },
          toilet: {
            limits: authored("toilet", [
              "mass",
              "width",
              "ring",
              "lid",
              "openingWidth",
              "openingDepth",
              "wellDepth",
              "floorWidth",
              "floorDepth",
              "footWidth",
              "footDepth",
            ]),
            choices: {
              source: specimenChoice<Dimension>(
                source,
                SANITARY_BANDS.toilet,
                SANITARY_UNITS,
              ),
            },
          },
          bathtub: {
            limits: {
              wellDepth: {
                unit: "m",
                minimum: "waterDepth",
                maximum: "rim",
                open: "both",
                required: true,
                source:
                  "Overflow below the rim and a well floor above the slab",
              },
            },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                SANITARY_BANDS.bathtub,
                SANITARY_UNITS,
              ),
            },
          },
          shower: {
            limits: authored("shower", [
              "mass",
              "wall",
              "wallHeight",
              "seatThickness",
              "valveRadius",
              "valveProjection",
              "valveTurn",
              "sprayHeight",
              "sprayReach",
              "headRadius",
              "headThickness",
              "armRadius",
              "drainRadius",
              "drainRise",
            ]),
            choices: {
              source: {
                ...stall,
                options: {
                  published: { ...stall.options.published, limits: STALL },
                  specimen: {
                    limits: {
                      ...stall.options.specimen.limits,
                      ...authored("shower", ["threshold", "seatGap"]),
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    constraints: ROWS[kind],
  };
}
type Dimension = AutoMovieArchetypeSanitary.Dimension;

/** The middle of the deck that a centred bowl leaves behind itself. */
const DECK = scaled(
  0.25,
  difference(quantity<Dimension>("depth"), quantity<Dimension>("bowlDepth")),
);

type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** The most that the rule for a transfer shower allows, metres. */
const STALL: Limits = {
  threshold: {
    unit: "m",
    minimum: 0,
    maximum: 0.013,
    open: "minimum",
    required: true,
    source: noted(SANITARY_ADA, "608.7, a transfer shower's threshold at most 1/2 in (13 mm) high"),
  },
  seatGap: {
    unit: "m",
    minimum: 0,
    maximum: 0.075,
    open: "minimum",
    required: true,
    source: noted(SANITARY_ADA, "610.3, the seat ends at most 3 in (75 mm) from the compartment entry"),
  },
};

/** Each kind in words. */
const NAMES: Readonly<Record<AutoMovieArchetypeSanitary.Kind, string>> = {
  washbasin: "washbasin",
  kitchenSink: "kitchen sink",
  toilet: "toilet",
  bathtub: "bathtub",
  shower: "shower",
};

/** The author states each of these dimensions of this kind. */
function authored(
  kind: AutoMovieArchetypeSanitary.Kind,
  dimensions: readonly Dimension[],
): Limits {
  const limits: Limits = {};
  for (const key of dimensions)
    limits[key] = authoredLimit(SANITARY_UNITS[key], `A ${NAMES[kind]} has a ${key}.`);
  return limits;
}

/** Where the water of a mixer on the deck falls. */
const FALLS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { tapReach: 1, deck: -1 },
    minimum: 0,
    reason: "The water falls into the bowl, not on the deck.",
  },
  {
    terms: { tapReach: 1, deck: -1, bowlDepth: -1 },
    maximum: 0,
    reason: "The water falls into the bowl, not before it.",
  },
];

/**
 * How each fixture's lengths are divided among its parts. What its parts keep
 * from one another, each fixture's own relations state.
 */
const ROWS: Readonly<
  Record<
    AutoMovieArchetypeSanitary.Kind,
    readonly IAutoMovieModelConstraint<Dimension>[]
  >
> = {
  washbasin: [
    {
      terms: { width: 1, bowlWidth: -1 },
      minimum: 0,
      reason: "The bowl lies between the basin's sides.",
    },
    {
      terms: { deck: 1, tapDiameter: -0.5 },
      minimum: 0,
      reason: "The mixer stands on the deck behind the bowl.",
    },
    ...FALLS,
  ],
  kitchenSink: [
    {
      terms: { width: 1, bowlWidth: -1, floorThickness: -2 },
      minimum: 0,
      reason: "The bowl hangs between the worktop's sides.",
    },
    {
      terms: { deck: 1, tapDiameter: -0.5, floorThickness: -1 },
      minimum: 0,
      reason: "The mixer stands on the worktop behind the bowl.",
    },
    ...FALLS,
  ],
  toilet: [
    {
      terms: { width: 1, openingWidth: -1 },
      minimum: 0,
      reason: "The opening lies inside the seat ring.",
    },
    {
      terms: { seatDepth: 1, openingDepth: -1 },
      minimum: 0,
      reason: "The opening lies inside the seat ring.",
    },
    {
      terms: { width: 1, floorWidth: -1 },
      minimum: 0,
      reason: "The bowl's hollow lies inside its wall.",
    },
    {
      terms: { seatDepth: 1, floorDepth: -1 },
      minimum: 0,
      reason: "The bowl's hollow lies inside its wall.",
    },
    {
      terms: { seat: 1, ring: -1, wellDepth: -1 },
      minimum: 0,
      reason: "The bowl's floor lies above the room's.",
    },

    {
      terms: { tankTop: 1, seat: -1, ring: 1 },
      minimum: 0,
      reason: "The tank rises over the bowl.",
    },
  ],
  bathtub: [
    {
      terms: { length: 1, wellLength: -1 },
      minimum: 0,
      reason: "The well lies inside the bath.",
    },
    {
      terms: { width: 1, wellWidth: -1 },
      minimum: 0,
      reason: "The well lies inside the bath.",
    },
  ],
  shower: [
    {
      terms: { interior: 1, seatGap: -1 },
      minimum: 0,
      reason: "The seat ends before the entry.",
    },

    {
      terms: { interior: 1, seatDepth: -1, valveProjection: -1 },
      minimum: 0,
      reason: "The stall has room between its seat and its valve.",
    },
  ],
};
