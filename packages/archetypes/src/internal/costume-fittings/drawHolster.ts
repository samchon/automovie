import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { HOLSTER_BANDS } from "../wearable-geometry/HOLSTER_BANDS";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { HOLSTER_BLADES } from "../wearable-geometry/HOLSTER_BLADES";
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

const QUIVER_SLOTS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 1,
  maximum: null,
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

/** The opening each kind keeps between its walls. */
const OPENINGS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    readonly IAutoMovieModelConstraint<Dimension>[]
  >
> = {
  holster: opening({ thickness: 0, width: 0 }, "pouch"),
  scabbard: opening({ thickness: 0, width: 0 }, "scabbard"),
  sheath: opening({ thickness: 0, width: 0 }, "sheath"),
  quiver: opening({ diameter: 0 }, "quiver"),
  pouch: opening(
    {
      thickness: CARTRIDGE_BOX_PLACES.across,
      length: CARTRIDGE_BOX_PLACES.along,
    },
    "cartridge box, wide enough for its tins,",
  ),
};

/** Each outer size less two walls leaves at least the stated opening. */
function opening(
  least: Readonly<Partial<Record<Dimension, number>>>,
  carrier: string,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  return (Object.keys(least) as Dimension[]).map((outer) => ({
    terms: { [outer]: 1, wall: -2 },
    minimum: least[outer]!,
    reason: `The ${carrier} is open between its walls.`,
  }));
}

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
              wall: POSITIVE_LENGTH,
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
              wall: POSITIVE_LENGTH,
              slots: QUIVER_SLOTS,
              mass: POSITIVE_MASS,
            },
          },
          pouch: {
            bands: HOLSTER_BANDS.pouch,
            limits: {
              wall: POSITIVE_LENGTH,
              flapThickness: POSITIVE_LENGTH,
              flapOpen: FLAP_OPEN,
              mass: POSITIVE_MASS,
            },
          },
        },
      },
    },
    constraints: OPENINGS[kind],
  };
}
