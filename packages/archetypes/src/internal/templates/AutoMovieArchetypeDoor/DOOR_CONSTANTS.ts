import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;
const DOOR_ADA = { type: "web" as const, title: "2010 ADA Standards", address: "https://www.access-board.gov/ada/chapter/ch04/" as const };
const HARDWARE_ADA = { type: "web" as const, title: "2010 ADA Standards 404.2.7, door hardware 34 in (865 mm) minimum and 48 in (1220 mm) maximum above the floor", address: "https://www.access-board.gov/ada/chapter/ch04/" as const };

const DOOR_PULL_HEIGHT: number = 42 * INCH;
const DOOR_PLATE_HEIGHT: number = 45 * INCH;
const DOOR_PLATE = { width: 4 * INCH, height: 16 * INCH } as const;
const DOOR_PULL = { length: 0.2, clearance: 0.038 } as const;

const DOOR_UNITS: Readonly<Record<
  "width" | "height" | "thickness" | "hardwareHeight" | "backset" | "grip" | "projection" | "latchTurn" | "swing" | "force" | "mass",
  AutoMovieModelUnit
>> = {
  width: "m", height: "m", thickness: "m", hardwareHeight: "m", backset: "m",
  grip: "m", projection: "m", latchTurn: "degrees", swing: "degrees", force: "N", mass: "kg",
};
const DOOR_LEAF_BANDS: Readonly<Partial<Record<keyof typeof DOOR_UNITS, IAutoMovieModelValue>>> = {
  force: AutoMovieArchetypeDraw.value("N", 22.2, { ...DOOR_ADA, reads: "404.2.9, design the interior door at the 5 lbf (22.2 N) opening-force limit" }),
  mass: AutoMovieArchetypeDraw.value("kg", 74 * POUND, {
    type: "web" as const,
    title: "Masonite 36 by 80 inch six-panel solid-core prehung composite unit, specification weight 74 lb",
    address: "https://www.lowes.com/pd/Masonite-Traditional-Primed-6-Panel-Solid-Core-Molded-Composite-Pre-Hung-Door-Common-36-in-x-80-in-Actual-37-5-in-x-81-5-in/1000053923" as const,
  }),
};
const DOOR_SWING_BAND: IAutoMovieModelValue = AutoMovieArchetypeDraw.value("degrees", 90, { ...DOOR_ADA, reads: "404.2.3 measures the clear width with the door open 90 degrees" });

const DOOR_SIZES = {
  width: { "2ft10in": { figures: { width: 2 * FOOT + 10 * INCH } }, "3ft0in": { figures: { width: 3 * FOOT } } },
  height: { "6ft8in": { figures: { height: 6 * FOOT + 8 * INCH } }, "7ft0in": { figures: { height: 7 * FOOT } } },
  thickness: { "1-3/8in": { figures: { thickness: (1 + 3 / 8) * INCH } }, "1-3/4in": { figures: { thickness: (1 + 3 / 4) * INCH } } },
  backset: { "2-3/8in": { figures: { backset: (2 + 3 / 8) * INCH } }, "2-3/4in": { figures: { backset: (2 + 3 / 4) * INCH } } },
  lever: {
    ATH: { figures: { grip: (4 + 9 / 16) * INCH, projection: (3 + 5 / 16) * INCH } },
    BRK: { figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 16) * INCH } },
    BRW: { figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 16) * INCH } },
    LAT: { figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 8) * INCH } },
    LON: { figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 8) * INCH } },
    OME: { figures: { grip: (5 + 1 / 16) * INCH, projection: (3 + 5 / 16) * INCH } },
    RHO: { figures: { grip: (4 + 9 / 16) * INCH, projection: (2 + 15 / 16) * INCH } },
    SPA: { figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 2) * INCH } },
    TLR: { figures: { grip: (4 + 15 / 16) * INCH, projection: 3 * INCH } },
  },
} as const;
const DOOR_BUILD = {
  jamb: 0.05, frame: 0.1, rest: 0.1, bar: 0.011,
  plate: { ...DOOR_PLATE, y: DOOR_PLATE_HEIGHT, thickness: 0.002 },
  pull: { ...DOOR_PULL, y: DOOR_PULL_HEIGHT },
  latchBolt: { throw: 0.0127, height: 0.022, thickness: 0.014, release: 0.8 },
  deadbolt: { throw: 0.025, sunk: 0.0005, holds: 0.2, diameter: 0.024, rose: 0.008, thumbturnHeight: 0.012, thumbturnDepth: 0.012, keywayWidth: 0.12, keywayHeight: 0.45, keywayDepth: 0.0006 },
  strike: 0.002, breaking: 80,
} as const;
const DOOR_COLORS = { leaf: "#b08a60", frame: "#d8d2c4", metal: "#8a8d91", bolt: "#b08d57", keyway: "#1f1a12" } as const;
const DOOR_BANDS: Readonly<Record<"lever" | "knob" | "plate" | "sliding", Readonly<Partial<Record<keyof typeof DOOR_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  lever: {
    ...DOOR_LEAF_BANDS, swing: DOOR_SWING_BAND,
    hardwareHeight: AutoMovieArchetypeDraw.band("m", 0.865, 1.22, HARDWARE_ADA),
    latchTurn: AutoMovieArchetypeDraw.band("degrees", 45, 78, {
      type: "web" as const,
      title: "Hampton Products, PPR Levers Degree of Motion",
      address: "https://hampton-products.zendesk.com/hc/en-us/articles/360052645693-PPR-Levers-Degree-of-Motion" as const,
      reads: "a lever turns 45 to 78 degrees to draw the latch",
    }),
  },
  knob: { ...DOOR_LEAF_BANDS, swing: DOOR_SWING_BAND, hardwareHeight: AutoMovieArchetypeDraw.band("m", 0.865, 1.22, HARDWARE_ADA) },
  plate: { ...DOOR_LEAF_BANDS, swing: DOOR_SWING_BAND },
  sliding: { ...DOOR_LEAF_BANDS, hardwareHeight: AutoMovieArchetypeDraw.band("m", 0.865, 1.22, HARDWARE_ADA) },
};

export const DOOR_CONSTANTS = { DOOR_PULL_HEIGHT, DOOR_PLATE_HEIGHT, DOOR_PLATE, DOOR_PULL, DOOR_UNITS, DOOR_SIZES, DOOR_BUILD, DOOR_COLORS, DOOR_BANDS };
