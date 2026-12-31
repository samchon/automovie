import type { AutoMovieModelUnit } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH, POUND } = AutoMovieArchetypeUnits;

const BIN_UNITS: Readonly<Record<
  | "width" | "depth" | "height" | "top" | "overallDepth" | "baseDepth" | "handle" | "wheel" | "mass"
  | "wall" | "bar" | "axle" | "wheelWidth" | "waist" | "lidThickness" | "pocketWidth" | "pocketHeight" | "lidTravel",
  AutoMovieModelUnit
>> = {
  width: "m", depth: "m", height: "m", top: "m", overallDepth: "m", baseDepth: "m", waist: "m",
  handle: "m", wheel: "m", wheelWidth: "m", bar: "m", axle: "m", wall: "m",
  lidThickness: "m", pocketWidth: "m", pocketHeight: "m", lidTravel: "degrees", mass: "kg",
};
const BIN_MODELS = {
  wheelieBin: {
    "240L": { width: 0.585, depth: 0.66, height: 0.99, top: 1.06, overallDepth: 0.73, handle: 0.4, wheel: 0.2, mass: 12.5 },
    "360L": { width: 0.68, depth: 0.77, height: 1.028, top: 1.1, overallDepth: 0.848, handle: 0.52, wheel: 0.25, mass: 17 },
  },
  dumpster: {
    "2yd": { width: (81 + 7 / 8) * INCH, depth: (39 + 3 / 4) * INCH, height: (40 + 15 / 16) * INCH, top: (45 + 1 / 4) * INCH, baseDepth: 34 * INCH, mass: 505 * POUND },
    "3yd": { width: (82 + 7 / 16) * INCH, depth: (46 + 3 / 4) * INCH, height: (48 + 1 / 2) * INCH, top: (52 + 11 / 16) * INCH, baseDepth: 42 * INCH, mass: 602 * POUND },
  },
} as const;
const BIN_COLORS = { wheelieBin: { body: "#2f6b3a", wheel: "#1d1d1d" }, dumpster: { body: "#2c4f7c", lid: "#1d1d1d" } } as const;

export const BIN_CONSTANTS = { BIN_UNITS, BIN_MODELS, BIN_COLORS };
