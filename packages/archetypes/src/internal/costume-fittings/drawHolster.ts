import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { countLimit } from "../authored-measures/countLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { HOLSTER_BANDS } from "../wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../wearable-geometry/HOLSTER_BLADES";
import { HOLSTER_BLADE_BANDS } from "../wearable-geometry/HOLSTER_BLADE_BANDS";
import { HOLSTER_MODELS } from "./HOLSTER_MODELS";
import { HOLSTER_UNITS } from "./HOLSTER_UNITS";

type Dimension = AutoMovieArchetypeHolster.Dimension;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured carrier dimension in metres.",
};

const POSITIVE_MASS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured carrier mass in kilograms.",
};

const THROAT_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: "length",
  open: "both",
  unit: "m",
  source: "Authored metal throat length shorter than the blade carrier.",
};

const THROAT_LIP: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Authored throat lip overhang past the body width and thickness.",
};

const QUIVER_SLOTS: IAutoMovieModelLimit<Dimension> = countLimit(
  1,
  "Authored whole number of arrow slots in the quiver.",
);

const FLAP_OPEN: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: 360,
  open: "minimum",
  unit: "degrees",
  source: "Authored cartridge-box flap opening angle in degrees.",
};

/**
 * Shared draw specification for all five worn weapon and ammunition carriers:
 * belt holster, scabbard, sheath, quiver and cartridge box.
 *
 * @param kind The carrier.
 * @param params The author's sizes and choices.
 * @param seed Draws what the author leaves free.
 * @param places How many cartridges the tins of a cartridge box have room for.
 */
export function drawHolster(
  kind: AutoMovieArchetypeHolster.Kind,
  params: Partial<Record<Dimension, number>> & {
    model?: AutoMovieArchetypeHolster.Ride;
    blade?: AutoMovieArchetypeHolster.Blade;
    sizes?: "published" | "specimen";
  },
  seed?: number,
  places: number | null = null,
): IAutoMovieModelDraw<Dimension> {
  const { midRide, lowRide, highRide } = HOLSTER_MODELS.holster!;
  const { scabbard, sheath } = HOLSTER_BLADES;
  // The author states the size of the blade's carrier, or its source does.
  const made = (
    fit: AutoMovieArchetypeHolster.Fitted,
    ranges: Readonly<Partial<Record<"length", IAutoMovieModelBand>>> = {},
  ): IAutoMovieModelOption<Dimension> => {
    const { length, width } = params;
    const banded = length === undefined ? ranges.length : undefined;
    return {
      limits: {
        ...(length === undefined && (banded ?? fit.length) !== undefined
          ? {}
          : { length: POSITIVE_LENGTH }),
        ...(width === undefined && fit.width !== undefined
          ? {}
          : { width: POSITIVE_LENGTH }),
      },
      ...(banded === undefined ? {} : { bands: { length: banded } }),
      laws: {
        ...(length === undefined && fit.length !== undefined
          ? { length: fit.length }
          : {}),
        ...(width === undefined && fit.width !== undefined
          ? { width: fit.width }
          : {}),
      },
    };
  };
  return {
    family: "holster",
    units: HOLSTER_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      ride: params.ride,
      depth: params.depth,
      length: params.length,
      width: params.width,
      thickness: params.thickness,
      diameter: params.diameter,
      slots: params.slots,
      mass: params.mass,
      wall: params.wall,
      exposed: params.exposed,
      loopThickness: params.loopThickness,
      loopHeight: params.loopHeight,
      loopWidth: params.loopWidth,
      throat: params.throat,
      throatLip: params.throatLip,
      flapThickness: params.flapThickness,
      flapOpen: params.flapOpen,
    },
    choices: {
      kind: {
        value: kind,
        options: {
          holster: {
            limits: {
              depth: POSITIVE_LENGTH,
              width: POSITIVE_LENGTH,
              thickness: POSITIVE_LENGTH,
              wall: POSITIVE_LENGTH,
              exposed: POSITIVE_LENGTH,
              loopThickness: POSITIVE_LENGTH,
              loopHeight: POSITIVE_LENGTH,
              loopWidth: POSITIVE_LENGTH,
              mass: POSITIVE_MASS,
            },
            choices: {
              model: {
                value: kind === "holster" ? params.model : undefined,
                options: {
                  midRide: { figures: midRide },
                  lowRide: { figures: lowRide },
                  highRide: { figures: highRide },
                },
              },
            },
          },
          scabbard: {
            limits: {
              thickness: POSITIVE_LENGTH,
              wall: POSITIVE_LENGTH,
              throat: THROAT_LENGTH,
              throatLip: THROAT_LIP,
              mass: { ...POSITIVE_MASS, required: undefined },
            },
            choices: {
              blade: {
                value: kind === "scabbard" ? params.blade : undefined,
                options: {
                  crecy: { laws: scabbard.crecy },
                  regent: { laws: scabbard.regent },
                  knight: { laws: scabbard.knight },
                  poitiers: { laws: scabbard.poitiers },
                  sabre: made({}, HOLSTER_BLADE_BANDS.sabre),
                  katana: made({}, HOLSTER_BLADE_BANDS.katana),
                  rapier: made(scabbard.rapier),
                },
              },
            },
          },
          sheath: {
            limits: {
              thickness: POSITIVE_LENGTH,
              wall: POSITIVE_LENGTH,
              throat: THROAT_LENGTH,
              throatLip: THROAT_LIP,
              mass: { ...POSITIVE_MASS, required: undefined },
            },
            choices: {
              blade: {
                value: kind === "sheath" ? params.blade : undefined,
                options: {
                  dagger: made(sheath.dagger),
                  knife: made(sheath.knife),
                },
              },
            },
          },
          quiver: {
            limits: {
              length: POSITIVE_LENGTH,
              diameter: POSITIVE_LENGTH,
              wall: POSITIVE_LENGTH,
              slots: QUIVER_SLOTS,
              mass: POSITIVE_MASS,
            },
          },
          pouch: {
            limits: {
              wall: POSITIVE_LENGTH,
              flapThickness: POSITIVE_LENGTH,
              flapOpen: FLAP_OPEN,
              slots: {
                ...countLimit<Dimension>(1, "Each cartridge stands in a place of the tins."),
                maximum: places,
              },
              mass: POSITIVE_MASS,
            },
            choices: {
              sizes: specimenChoice(
                params.sizes,
                HOLSTER_BANDS.pouch,
                HOLSTER_UNITS,
              ),
            },
          },
        },
      },
    },
  };
}
