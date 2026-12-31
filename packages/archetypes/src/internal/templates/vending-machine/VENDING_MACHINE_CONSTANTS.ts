import type { AutoMovieModelUnit, IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeVendingMachine } from "../../../templates/architecture/AutoMovieArchetypeVendingMachine";

const MERCHANT: IAutoMovieModelSource = {
  type: "web",
  title: "Crane Merchant brochure",
  address: "https://vendtrade.co.uk/wp-content/uploads/2024/08/Crane_Merchant_Brochure.pdf",
  reads: "Merchant 4 1830 mm high, 813 mm deep, 895 mm wide; Merchant 6 1830 mm high, 813 mm deep, 1180 mm wide",
} as const;

const UNITS: Readonly<Record<AutoMovieArchetypeVendingMachine.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};

const MODELS: Readonly<
  Record<
    AutoMovieArchetypeVendingMachine.Model,
    Readonly<Partial<Record<AutoMovieArchetypeVendingMachine.Dimension, number>>>
  >
> = {
  "Merchant 4": { width: 0.895 },
  "Merchant 6": { width: 1.18 },
};

const BANDS: Readonly<Partial<Record<AutoMovieArchetypeVendingMachine.Dimension, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 1.83, MERCHANT),
  depth: AutoMovieArchetypeDraw.value("m", 0.813, MERCHANT),
};

const BUILD: AutoMovieArchetypeVendingMachine.IBuild = {
  density: 1000,
  wall: 0.03,
  door: 0.05,
  controls: 0.25,
  window: { bottom: 0.6, margin: 0.06, glass: 0.006 },
  trays: { count: 6, thickness: 0.02, chute: 0.12 },
  goods: { columns: 8, width: 0.06, height: 0.14, depth: 0.04, density: 200 },
  bin: { bottom: 0.25, height: 0.2, depth: 0.25 },
  flap: { thickness: 0.01, gap: 0.003, swing: 70 },
  keypad: {
    y: 1.2,
    columns: 3,
    rows: 4,
    pitch: 0.03,
    cap: 0.022,
    depth: 0.01,
    travel: 0.002,
  },
  display: { y: 1.45, width: 0.12, height: 0.04, recess: 0.005 },
  slots: {
    noteSlot: { y: 1.35, width: 0.08, height: 0.012 },
    cardReader: { y: 1.05, width: 0.09, height: 0.006 },
    coinSlot: { y: 0.97, width: 0.004, height: 0.03 },
  },
};

const COLORS: Readonly<Record<AutoMovieArchetypeVendingMachine.Colored, string>> = {
  cabinet: "#b3202a",
  trim: "#2c2f33",
  glass: "#cfe3e8",
  display: "#26332c",
  key: "#c9ccd0",
  tray: "#8d9196",
};

const PACKETS: readonly [string, ...string[]] = [
  "#c8452f",
  "#e0a83a",
  "#3f7f4c",
  "#38659a",
];

/** Single-export constants for snack vending machine declarations. */
export const VENDING_MACHINE_CONSTANTS = {
  VENDING_MACHINE_UNITS: UNITS,
  VENDING_MACHINE_MODELS: MODELS,
  VENDING_MACHINE_BANDS: BANDS,
  VENDING_MACHINE_BUILD: BUILD,
  VENDING_MACHINE_COLORS: COLORS,
  PACKET_COLORS: PACKETS,
  VENDING_MACHINE_REFERENCE_MASS: 300,
  VENDING_MACHINE_CHOICES: {
    model: ["Merchant 4", "Merchant 6"] as readonly AutoMovieArchetypeVendingMachine.Model[],
  },
} as const;
