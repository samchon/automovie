import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const MIRROR_BOBRICK = {
  type: "web" as const,
  title: "Bobrick B-290 technical data",
  address: "https://www.bobrick.com/wp-content/uploads/B-290_td.pdf" as const,
  reads: "Designer note 3 specifies outside-of-frame sizes 18 x 30, 18 x 36, 24 x 30, 24 x 36, 24 x 48, 24 x 60 and 24 x 72 in (W x H), a 3/4 x 3/4 in angle frame, 1/4 in glass, 3/4 in off the wall",
};
const MIRROR_IKORNNES = {
  type: "web" as const,
  title: "IKEA IKORNNES standing mirror 302.983.96",
  address: "https://www.ikea.com/gb/en/p/ikornnes-standing-mirror-ash-30298396" as const,
  reads: "width 52 cm, height 167 cm, depth 52 cm",
};

const MIRROR_SIZES = {
  wall: {
    "18x30": { width: 18 * AutoMovieArchetypeUnits.INCH, height: 30 * AutoMovieArchetypeUnits.INCH },
    "18x36": { width: 18 * AutoMovieArchetypeUnits.INCH, height: 36 * AutoMovieArchetypeUnits.INCH },
    "24x30": { width: 24 * AutoMovieArchetypeUnits.INCH, height: 30 * AutoMovieArchetypeUnits.INCH },
    "24x36": { width: 24 * AutoMovieArchetypeUnits.INCH, height: 36 * AutoMovieArchetypeUnits.INCH },
    "24x48": { width: 24 * AutoMovieArchetypeUnits.INCH, height: 48 * AutoMovieArchetypeUnits.INCH },
    "24x60": { width: 24 * AutoMovieArchetypeUnits.INCH, height: 60 * AutoMovieArchetypeUnits.INCH },
    "24x72": { width: 24 * AutoMovieArchetypeUnits.INCH, height: 72 * AutoMovieArchetypeUnits.INCH },
  },
} as const;
const MIRROR_UNITS: Readonly<Record<
  "width" | "height" | "bottom" | "frame" | "offset" | "depth" | "panel" | "foot" | "post" | "pivot" | "tilt" | "glass" | "mass",
  AutoMovieModelUnit
>> = {
  width: "m", height: "m", bottom: "m", frame: "m", offset: "m", depth: "m",
  panel: "m", foot: "m", post: "m", pivot: "m", tilt: "degrees", glass: "m", mass: "kg",
};
const MIRROR_COLORS = {
  wall: { frame: "#b9bec4", glass: "#dfe6ea" },
  cheval: { wood: "#a9825a", iron: "#5c5c5e", glass: "#dfe6ea" },
} as const;
const MIRROR_BUILD = { play: 0.003, pin: 1 / 3, rail: 0.5 } as const;
const MIRROR_BANDS: Readonly<Record<"wall" | "cheval", Readonly<Partial<Record<keyof typeof MIRROR_UNITS, IAutoMovieModelValue>>>>> = {
  wall: {
    frame: AutoMovieArchetypeDraw.value("m", 0.75 * AutoMovieArchetypeUnits.INCH, MIRROR_BOBRICK),
    offset: AutoMovieArchetypeDraw.value("m", 0.75 * AutoMovieArchetypeUnits.INCH, MIRROR_BOBRICK),
  },
  cheval: {
    width: AutoMovieArchetypeDraw.value("m", 52 * AutoMovieArchetypeUnits.CENTIMETRE, MIRROR_IKORNNES),
    height: AutoMovieArchetypeDraw.value("m", 167 * AutoMovieArchetypeUnits.CENTIMETRE, MIRROR_IKORNNES),
    depth: AutoMovieArchetypeDraw.value("m", 52 * AutoMovieArchetypeUnits.CENTIMETRE, MIRROR_IKORNNES),
  },
};
const MIRROR_REFERENCE = {
  wall: { bottom: 1.016, mass: 9, glass: 0.25 * AutoMovieArchetypeUnits.INCH },
  cheval: { panel: 0.03, foot: 0.04, mass: 10, glass: 0.25 * AutoMovieArchetypeUnits.INCH },
} as const;

export const MIRROR_CONSTANTS = { MIRROR_SIZES, MIRROR_UNITS, MIRROR_COLORS, MIRROR_BUILD, MIRROR_BANDS, MIRROR_REFERENCE };
