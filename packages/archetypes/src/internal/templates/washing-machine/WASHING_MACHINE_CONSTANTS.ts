import type { IAutoMovieModelSource, AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeWashingMachine } from "../../../templates/architecture/AutoMovieArchetypeWashingMachine";

const WASHER_SOURCE = {
  type: "web",
  title: "Bosch WAN28255GB, 845 x 598 x 590 mm, 1049 mm deep with the door open at 90 degrees, 66.3 kg",
  address: "https://www.bosch-home.com/mt/en/mkt-product/washers-dryers/washing-machines/frontloader/WAN28255GB",
} as const satisfies IAutoMovieModelSource;

const DRUM_SOURCE = {
  type: "web",
  title: "Bosch WAN28255GB specification sheet",
  address: "https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf",
  reads: "a drum of 65 l, which is 474.6 mm deep where each of its eight sides stands 203.3 mm from the axis",
} as const satisfies IAutoMovieModelSource;

const PORTHOLE_SOURCE = {
  type: "web",
  title: "Bosch WAN282X0GB, the 30 cm porthole of a related machine",
  address: "https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf",
  reads: "halved",
} as const satisfies IAutoMovieModelSource;

const PUBLIC_UNITS: Readonly<Record<AutoMovieArchetypeWashingMachine.Dimension, AutoMovieModelUnit>> = {
  height: "m",
  width: "m",
  depth: "m",
  door: "m",
  drumFlat: "m",
  drumDepth: "m",
  lipRadius: "m",
  mass: "kg",
};

const DRAW_UNITS = {
  ...PUBLIC_UNITS,
  drumShell: "m",
  drumHalfAngle: "degrees",
  drumCorner: "m",
  lipOuter: "m",
} as const satisfies Readonly<Record<string, AutoMovieModelUnit>>;

const BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeWashingMachine.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  height: AutoMovieArchetypeDraw.value("m", 0.845, WASHER_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 0.598, WASHER_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", 0.59, WASHER_SOURCE),
  door: AutoMovieArchetypeDraw.value("m", 0.459, {
    ...WASHER_SOURCE,
    reads: "the door opened square projects its own width, 1049 less 590 mm",
  }),
  drumFlat: AutoMovieArchetypeDraw.value("m", 0.2033, DRUM_SOURCE),
  drumDepth: AutoMovieArchetypeDraw.value("m", 0.4746, DRUM_SOURCE),
  lipRadius: AutoMovieArchetypeDraw.value("m", 0.15, PORTHOLE_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 66.3, WASHER_SOURCE),
};

const BUILD: AutoMovieArchetypeWashingMachine.IBuild = {
  panel: 0.15,
  door: 0.05,
  swing: 160,
  lip: 0.03,
  sheet: 0.003,
  gap: 0.006,
  shaft: 0.02,
  handle: { length: 0.1, radius: 0.01, inset: 0.04 },
  dial: {
    radius: 0.03,
    length: 0.03,
    inset: 0.1,
    turn: 180,
    mark: { width: 1 / 6, height: 1, depth: 0.001 },
  },
};

const COLORS: Readonly<Record<AutoMovieArchetypeWashingMachine.Colored, string>> = {
  body: "#e9eae6",
  dark: "#3a3d42",
  metal: "#b9bcc0",
  ring: "#c9ccd1",
};

/** Single-export constants for front-loading washing machine declarations. */
export const WASHING_MACHINE_CONSTANTS = {
  WASHER_UNITS: PUBLIC_UNITS,
  WASHER_DRAW_UNITS: DRAW_UNITS,
  WASHER_BANDS: BANDS,
  WASHER_BUILD: BUILD,
  WASHER_COLORS: COLORS,
  DRUM_SIDES: 8,
} as const;
