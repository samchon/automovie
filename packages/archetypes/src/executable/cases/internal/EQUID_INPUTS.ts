import { AutoMovieArchetypeHorse } from "../../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeEquine } from "../../../models/animals/equine/AutoMovieArchetypeEquine";

// Synthetic specimens for exercising independent inputs. The common rig and
// fitting dimensions come from the original coarse models.
// No cohort supplies the fitted mass or a biological law for the other sizes.
const horse = {
  location: { file: "src/executable/cases/internal/EQUID_INPUTS.ts", line: 8, column: 15 },
  body: AutoMovieArchetypeHorse.BODY,
  tack: "bare",
  withersHeight: 1.72, girth: 2.04, mass: 640, saddleBehind: 0.45, tempo: 0,
} as const;

const bridle = { leadGrip: 0.3, reinGrip: 0.2, reinWidth: 0.015875 };
const riding = {
  ...bridle, seatSize: 0.4318, saddleMass: 5.4,
  stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6,
  letOut: 0.1, takeUp: 0.1,
};
const mane = { maneGrip: 0.03, maneRun: 0.2 };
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
  pony: { ...horse, withersHeight: 51 * 0.0254, girth: 64 * 0.0254, mass: 722 * 0.45359237 },
  // López-Yáñez et al. 2025, Rev Mex Cienc Pecu 16 (Supl 4), Table 1.
  donkey: { ...horse, withersHeight: 1.1262, girth: 1.212, mass: 151.4 },
  mule: { ...horse, ...AutoMovieArchetypeMule.MEASURES.female },
  // Semina Ciências Agrárias 47(1), 2026, Table 6, colts at birth.
  // https://ojs.uel.br/revistas/uel/index.php/semagrarias/article/download/52486/53369/305878#page=12
  foal: { ...horse, age: 0, withersHeight: 0.9235, girth: 0.7504, mass: 34.31 },
  equipment: {
    bare: { tack: "bare" },
    bareback: { tack: "bareback", ...bridle, seatWidth: 0.3, seatSize: 0.45 },
    saddle: { tack: "saddle", ...mane, ...riding },
    harness: { tack: "harness", ...harness },
    both: { tack: "both", ...mane, ...riding, ...harness },
    double: { tack: "double", ...mane, seatWidth: 0.3, ...riding, pillion: { depth: 0.32, thick: 0.03, gap: 0.02 } },
    trick: { tack: "trick", ...mane, seatWidth: 0.3, ...riding, trick: { horn: 0.12, strap: 0.25, hippodrome: 0.03 } },
    sidesaddle: {
      ...riding, tack: "sidesaddle", seatWidth: 0.36, near: 0.04, rise: 0.1,
      stirrupDrop: 0.575, saddleMass: 10,
    },
    pack: {
      tack: "pack", along: 0.5842, across: 0.635, thickness: 0.04,
      padMass: 95 * 0.45359237 / 2, segments: 6, strap: 0.012,
      croupClearance: 0.1, leadGrip: 0.3,
    },
    surcingle: {
      tack: "surcingle", seatSize: 0.45, ahead: 0.2, spread: 0.22,
      radius: 0.02, segments: 8, handle: { rise: 0.12, length: 0.12 },
      pad: { thick: 0.03, length: 0.6, width: 0.5 },
    },
  } satisfies { [T in AutoMovieArchetypeEquine.Tack]: Omit<Extract<AutoMovieArchetypeEquine.IParams, { tack: T }>, keyof AutoMovieArchetypeEquine.IBody> },
} as const;
