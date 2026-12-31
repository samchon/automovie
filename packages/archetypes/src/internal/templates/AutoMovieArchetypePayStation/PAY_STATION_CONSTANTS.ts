import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const STRADA = {
  type: "web" as const,
  title: "Parkeon/Flowbird StradaPAL installation manual",
  address: "https://us.support.flowbird.group/hc/en-us/article_attachments/13368519985939" as const,
};

const PAY_STATION_UNITS: Readonly<Record<"width" | "height" | "depth" | "mass", AutoMovieModelUnit>> = {
  width: "m", height: "m", depth: "m", mass: "kg",
};
const PAY_STATION_COLORS = { cabinet: "#2b5797", display: "#26332c", button: "#c9ccd0" } as const;
const PAY_STATION_BANDS: Readonly<Partial<Record<keyof typeof PAY_STATION_UNITS, IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 0.29, { ...STRADA, reads: "the body" }),
  height: AutoMovieArchetypeDraw.value("m", 1.488, { ...STRADA, reads: "the body" }),
  depth: AutoMovieArchetypeDraw.value("m", 0.328, { ...STRADA, reads: "the body" }),
};
const PAY_STATION_BUILD = {
  density: 400,
  fittingDensity: 1050,
  spacer: 0.09,
  head: { width: 0.475, height: 0.226, depth: 0.379 },
  pocket: 0.1,
  display: { x: -0.12, y: 0.045, width: 0.16, height: 0.08, recess: 0.005 },
  button: { radius: 0.012, proud: 0.004, travel: 0.002 },
  buttons: {
    keyPlus: { x: 0.03, y: 0.065 },
    keyMinus: { x: 0.07, y: 0.065 },
    keyCancel: { x: 0.03, y: 0.025 },
    keyOk: { x: 0.07, y: 0.025 },
  },
  slots: {
    coinSlot: { x: 0.16, y: 0.06, width: 0.004, height: 0.03 },
    cardReader: { x: 0.16, y: -0.02, width: 0.09, height: 0.006 },
    ticket: { x: -0.12, y: -0.055, width: 0.085, height: 0.03 },
  },
} as const;
const PAY_STATION_REFERENCE = { mass: 75 } as const;

export const PAY_STATION_CONSTANTS = { PAY_STATION_UNITS, PAY_STATION_COLORS, PAY_STATION_BANDS, PAY_STATION_BUILD, PAY_STATION_REFERENCE };
