import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { SANITARY_ADA } from "./SANITARY_ADA";
import { SANITARY_BANDS } from "./SANITARY_BANDS";
import { SANITARY_UNITS } from "./SANITARY_UNITS";

type Dimension = AutoMovieArchetypeSanitary.Dimension;
type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** The dimensions of a bathroom fixture, a published one or a measured one. */
export function drawSanitary(
  kind: AutoMovieArchetypeSanitary.Kind,
  params: Readonly<Partial<Record<Dimension, number>>> & {
    source?: "published" | "specimen";
  },
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { source } = params;
  const stall = specimenChoice<Dimension>(
    source,
    SANITARY_BANDS.shower,
    SANITARY_UNITS,
  );
  return {
    family: "sanitary",
    units: SANITARY_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          washbasin: {
            limits: authored("washbasin", [
              "mass",
              "rim",
              "floorThickness",
              "tapDiameter",
              "spoutDiameter",
              "leverWidth",
              "leverHeight",
              "leverDepth",
              "leverTurn",
              "leverLift",
            ]),
            choices: {
              source: specimenChoice<Dimension>(
                source,
                SANITARY_BANDS.washbasin,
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

/** The most that the rule for a transfer shower allows, metres. */
const STALL: Limits = {
  threshold: {
    unit: "m",
    minimum: 0,
    maximum: 0.013,
    open: "minimum",
    required: true,
    source: `${SANITARY_ADA} 608.7, a transfer shower's threshold at most 1/2 in (13 mm) high`,
  },
  seatGap: {
    unit: "m",
    minimum: 0,
    maximum: 0.075,
    open: "minimum",
    required: true,
    source: `${SANITARY_ADA} 610.3, the seat ends at most 3 in (75 mm) from the compartment entry`,
  },
};

/** The author states each of these dimensions of this kind. */
function authored(
  kind: AutoMovieArchetypeSanitary.Kind,
  dimensions: readonly Dimension[],
): Limits {
  const limits: Limits = {};
  for (const key of dimensions)
    limits[key] = authoredLimit(SANITARY_UNITS[key], `A ${kind} has a ${key}.`);
  return limits;
}

/**
 * What the sizes of one fixture leave to one another.
 *
 * @todo Waits for geometry's relation between named parts and sites of a model:
 *   keep apart, lie inside, rest on. Then that relation replaces these rows.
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
      terms: { depth: 0.5, bowlDepth: -0.5, tapDiameter: -1 },
      minimum: 0,
      reason: "The mixer stands on the deck behind the bowl.",
    },
    {
      terms: { rim: 1, basinDepth: -1, floorThickness: -1 },
      minimum: 0,
      reason: "The basin hangs above the floor.",
    },
    {
      terms: { tapHeight: 1, tapOutlet: -1, spoutDiameter: -1 },
      minimum: 0,
      reason: "The spout leaves the mixer below its lever.",
    },
    {
      terms: { tapDiameter: 1, spoutDiameter: -1 },
      minimum: 0,
      reason: "The spout is no thicker than the mixer.",
    },
    {
      terms: { tapReach: 1, depth: -0.25, bowlDepth: 0.25 },
      minimum: 0,
      reason: "The water falls into the bowl, not on the deck.",
    },
    {
      terms: { tapReach: 1, depth: -0.25, bowlDepth: -0.75 },
      maximum: 0,
      reason: "The water falls into the bowl, not before it.",
    },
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
      terms: { openingWidth: 1, floorWidth: -1 },
      minimum: 0,
      reason: "The bowl narrows downward.",
    },
    {
      terms: { openingDepth: 1, floorDepth: -1 },
      minimum: 0,
      reason: "The bowl narrows downward.",
    },
    {
      terms: { seat: 1, ring: -1, wellDepth: -1 },
      minimum: 0,
      reason: "The bowl's floor lies above the room's.",
    },
    {
      terms: { length: 1, seatDepth: -1, lid: -1, wallGap: -1, tankDepth: -1 },
      minimum: 0,
      reason: "The open lid stands before the tank.",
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
      terms: { seat: 1, seatThickness: -1 },
      minimum: 0,
      reason: "The seat lies over the floor.",
    },
    {
      terms: { interior: 1, seatDepth: -1, valveProjection: -1 },
      minimum: 0,
      reason: "The stall has room between its seat and its valve.",
    },
    {
      terms: { wallHeight: 1, threshold: -1, control: -1, valveRadius: -1 },
      minimum: 0,
      reason: "The valve lies on its wall.",
    },
    {
      terms: { sprayReach: 1, headRadius: -1 },
      minimum: 0,
      reason: "The shower head hangs clear of its wall.",
    },
    {
      terms: { interior: 1, sprayReach: -1, headRadius: -1 },
      minimum: 0,
      reason: "The shower head hangs inside the stall.",
    },
    {
      terms: {
        wallHeight: 1,
        threshold: -1,
        sprayHeight: -1,
        headThickness: -1,
        armRadius: -2,
      },
      minimum: 0,
      reason: "The shower's arm lies on its wall.",
    },
    {
      terms: { interior: 0.5, drainRadius: -1 },
      minimum: 0,
      reason: "The drain lies in the floor.",
    },
  ],
};
