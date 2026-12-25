import { AutoMovieArchetypeUnits } from "../../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHorse } from "../../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeEquid } from "../../../models/animals/equid/AutoMovieArchetypeEquid";

// Synthetic specimens for exercising independent inputs. The common rig and
// fitting dimensions come from the original coarse models.
// No cohort supplies the fitted mass or a biological law for the other sizes.
const horse = {
  body: AutoMovieArchetypeHorse.BODY,
  withersHeight: 1.72, girth: 2.04, mass: 640, saddleBehind: 0.45,
} as const;

const lead = { grip: 0.3 };
const bridle = { lead, reins: { grip: 0.2, width: 0.015875 } };
const riding = {
  seatSize: 0.4318, saddleMass: 5.4,
  stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6,
  letOut: 0.1, takeUp: 0.1,
};
const mane = { grip: 0.03, run: 0.2 };
const harness = {
  breechingDrop: 0.0762, strap: 0.012, segments: 6,
  pad: { width: 0.24, thickness: 0.04, length: 0.3 },
  terret: { x: 0.08, rise: 0.06 }, ring: 0.02,
  blinker: { height: 0.08, length: 0.1, along: 0.3 },
};

/** Independent authored examples in metres, kilograms, days and degrees. */
export const EQUID_INPUTS = {
  horse,
  mare: { ...horse, udder: { station: 0.3, drop: 0.15 } },
  // University of Minnesota Extension, Estimating actual and ideal bodyweight
  // of adult horses, pony row (53 animals), inches and pounds.
  pony: { ...horse, withersHeight: 51 * AutoMovieArchetypeUnits.INCH, girth: 64 * AutoMovieArchetypeUnits.INCH, mass: 722 * AutoMovieArchetypeUnits.POUND },
  // López-Yáñez et al. 2025, Rev Mex Cienc Pecu 16 (Supl 4), Table 1.
  donkey: { ...horse, withersHeight: 1.1262, girth: 1.212, mass: 151.4 },
  mule: { ...horse, ...AutoMovieArchetypeMule.MEASURES.female },
  // Semina Ciências Agrárias 47(1), 2026, Table 6, colts at birth.
  // https://ojs.uel.br/revistas/uel/index.php/semagrarias/article/download/52486/53369/305878#page=12
  foal: { ...horse, age: 0, withersHeight: 0.9235, girth: 0.7504, mass: 34.31 },
  equipment: {
    bare: {},
    bareback: { ...bridle, bareback: { seatWidth: 0.3, seatSize: 0.45 } },
    saddle: { ...bridle, mane, saddle: riding },
    harness: { harness },
    both: { ...bridle, mane, saddle: riding, harness },
    double: {
      ...bridle, mane,
      saddle: { ...riding, pillion: { width: 0.3, depth: 0.32, thick: 0.03, gap: 0.02 } },
    },
    trick: {
      ...bridle, mane,
      saddle: { ...riding, pommelWidth: 0.3, trick: { horn: 0.12, strap: 0.25, hippodrome: 0.03 } },
    },
    sidesaddle: {
      ...bridle,
      sideSaddle: {
        ...riding, seatWidth: 0.36, near: 0.04, rise: 0.1,
        stirrupDrop: 0.575, saddleMass: 10,
      },
    },
    pack: {
      lead,
      pack: {
        along: 0.5842, across: 0.635, thickness: 0.04,
        padMass: 95 * AutoMovieArchetypeUnits.POUND / 2, segments: 6, strap: 0.012,
        croupClearance: 0.1,
      },
    },
    surcingle: {
      surcingle: {
        seatSize: 0.45, ahead: 0.2, spread: 0.22,
        radius: 0.02, segments: 8, handle: { rise: 0.12, length: 0.12 },
        pad: { thick: 0.03, length: 0.6, width: 0.5 },
      },
    },
  } satisfies Record<string, AutoMovieArchetypeEquid.ITack>,
} as const;
