import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { HOLSTER_BANDS } from "../wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../wearable-geometry/HOLSTER_BLADES";
import { HOLSTER_MODELS } from "./HOLSTER_MODELS";
import { HOLSTER_SLOTS } from "./HOLSTER_SLOTS";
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

const QUIVER_SLOTS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 1,
  maximum: 10000,
  unit: "",
  source: "Authored whole number of arrow slots in the quiver.",
};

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
 */
export function drawHolster(
  kind: AutoMovieArchetypeHolster.Kind,
  params: Partial<Record<Dimension, number>> & {
    model?: AutoMovieArchetypeHolster.Ride;
    blade?: AutoMovieArchetypeHolster.Blade;
  },
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { midRide, lowRide, highRide } = HOLSTER_MODELS.holster!;
  const { scabbard } = HOLSTER_BLADES;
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
      slots:
        kind === "pouch"
          ? (params.slots ?? HOLSTER_SLOTS.pouch!.slots)
          : params.slots,
      mass: params.mass,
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
              throat: THROAT_LENGTH,
              throatLip: THROAT_LIP,
              mass: { ...POSITIVE_MASS, required: undefined },
            },
            choices: {
              blade: {
                value: kind === "scabbard" ? params.blade : undefined,
                options: {
                  crecy: { bands: scabbard.crecy },
                  regent: { bands: scabbard.regent },
                  knight: { bands: scabbard.knight },
                  poitiers: { bands: scabbard.poitiers },
                  sabre: {
                    limits: {
                      length: POSITIVE_LENGTH,
                      width: POSITIVE_LENGTH,
                    },
                  },
                  katana: {
                    limits: {
                      length: POSITIVE_LENGTH,
                      width: POSITIVE_LENGTH,
                    },
                  },
                  rapier: {
                    limits: {
                      length: POSITIVE_LENGTH,
                      width: POSITIVE_LENGTH,
                    },
                  },
                },
              },
            },
          },
          sheath: {
            limits: {
              length: POSITIVE_LENGTH,
              width: POSITIVE_LENGTH,
              thickness: POSITIVE_LENGTH,
              throat: THROAT_LENGTH,
              throatLip: THROAT_LIP,
              mass: { ...POSITIVE_MASS, required: undefined },
            },
            choices: {
              blade: {
                value: kind === "sheath" ? params.blade : undefined,
                options: {
                  dagger: {},
                  knife: {},
                },
              },
            },
          },
          quiver: {
            limits: {
              length: POSITIVE_LENGTH,
              diameter: POSITIVE_LENGTH,
              slots: QUIVER_SLOTS,
              mass: POSITIVE_MASS,
            },
          },
          pouch: {
            bands: HOLSTER_BANDS.pouch,
            limits: {
              flapThickness: POSITIVE_LENGTH,
              flapOpen: FLAP_OPEN,
              mass: POSITIVE_MASS,
            },
          },
        },
      },
    },
  };
}
