import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const NCR = { type: "web" as const, title: "NCR SelfServ 32 Site Preparation B006-6585-B000", address: "https://tranact.com/pdf/NCR-SS32-Site-Prep.pdf" as const };

const ATM_BUILD = {
  density: 400, fittingDensity: 1050, pocket: 0.1, bezel: 0.012,
  shelf: { top: 0.763, out: 0.174, thickness: 0.03 },
  keypad: {
    height: 0.786, depth: 0.089, pitch: 0.019, cap: 0.014, proud: 0.004, travel: 0.002, margin: 0.006,
    keys: [
      { id: "key1", column: -1, row: -1 }, { id: "key2", column: 0, row: -1 }, { id: "key3", column: 1, row: -1 },
      { id: "key4", column: -1, row: 0 }, { id: "key5", column: 0, row: 0 }, { id: "key6", column: 1, row: 0 },
      { id: "key7", column: -1, row: 1 }, { id: "key8", column: 0, row: 1 }, { id: "key9", column: 1, row: 1 },
      { id: "key0", column: 0, row: 2 },
      { id: "keyCancel", column: 2, row: -1, color: "cancel" as const },
      { id: "keyClear", column: 2, row: 0, color: "clear" as const },
      { id: "keyEnter", column: 2, row: 1, color: "enter" as const },
    ],
  },
  slots: {
    cardReader: { side: 1 as const, fromKey: 0.388, y: 1.039, depth: 0.152, width: 0.09, height: 0.006 },
    cash: { side: -1 as const, fromKey: 0.152, y: 0.822, depth: 0.152, width: 0.17, height: 0.02 },
    receipt: { side: 1 as const, fromKey: 0.472, y: 1.154, depth: 0.17, width: 0.085, height: 0.006 },
  },
  screen: { y: 1.126, depth: 0.244, width: 0.3048, height: 0.2286 },
} as const;
const ATM_COLORS = {
  cabinet: "#b3202a", screen: "#1d2a38", fitting: "#55595f",
  key: "#c9ccd0", cancel: "#b3202a", clear: "#d8b23a", enter: "#4f9a5b", bezel: "#2c2f33",
} as const;
const ATM_UNITS: Readonly<Record<"width" | "height" | "depth" | "mass", AutoMovieModelUnit>> = { width: "m", height: "m", depth: "m", mass: "kg" };
const ATM_BANDS: Readonly<Partial<Record<keyof typeof ATM_UNITS, IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 0.77, { ...NCR, reads: "the fascia" }),
  height: AutoMovieArchetypeDraw.value("m", 1.575, NCR),
  depth: AutoMovieArchetypeDraw.value("m", 0.8, NCR),
};
const ATM_REFERENCE = { width: 0.77, height: 1.575, depth: 0.8, mass: 325 } as const;

export const ATM_CONSTANTS = { ATM_BUILD, ATM_COLORS, ATM_UNITS, ATM_BANDS, ATM_REFERENCE };
