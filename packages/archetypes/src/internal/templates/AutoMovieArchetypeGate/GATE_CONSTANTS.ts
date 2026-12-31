import type {
  AutoMovieModelUnit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeGate } from "../../../templates/architecture/AutoMovieArchetypeGate";

const TRILOCK = {
  type: "web" as const,
  title: "Alvarado Trilock tripod turnstile specification",
  address: "https://www.alvaradomfg.com/" as const,
};
const SPEEDLANE = {
  type: "web" as const,
  title: "Boon Edam Speedlane Swing specification",
  address: "https://www.boonedam.com/" as const,
};

const GATE_KINDS = ["turnstile", "speedGate"] as const;
const GATE_UNITS: Readonly<
  Record<"passage" | "width" | "height" | "length" | "barrier" | "reach" | "arm" | "wing" | "mass", AutoMovieModelUnit>
> = {
  passage: "m", width: "m", height: "m", length: "m", barrier: "m",
  reach: "m", arm: "m", wing: "m", mass: "kg",
};
const GATE_COLORS = {
  cabinet: "#b9bec4",
  metal: "#55595f",
  wing: "#d6e6ef",
} as const;
const GATE_BUILD = {
  hub: { reach: 0.06, radius: 0.045, turn: 360 },
  wing: { foot: 0.2, post: 0.03, gap: 0.01, swing: 90 },
} as const;
const GATE_PASSAGES = {
  turnstile: {
    "457": { figures: { passage: 0.457 } },
    "508": { figures: { passage: 0.508 } },
    "559": { figures: { passage: 0.559 } },
  },
  speedGate: {
    "615": { figures: { passage: 0.615 } },
    "915": { figures: { passage: 0.915 } },
  },
} as const;
const GATE_REFERENCE = {
  turnstile: { mass: 60 },
  speedGate: { wing: 0.02, mass: 150 },
} as const;
const GATE_BANDS: Readonly<
  Record<AutoMovieArchetypeGate.Kind, Readonly<Partial<Record<keyof typeof GATE_UNITS, IAutoMovieModelValue>>>>
> = {
  turnstile: {
    width: AutoMovieArchetypeDraw.value("m", 0.178, TRILOCK),
    height: AutoMovieArchetypeDraw.value("m", 0.965, TRILOCK),
    length: AutoMovieArchetypeDraw.value("m", 0.686, TRILOCK),
    barrier: AutoMovieArchetypeDraw.value("m", 0.838, TRILOCK),
    reach: AutoMovieArchetypeDraw.value("m", 0.416, TRILOCK),
    arm: AutoMovieArchetypeDraw.value("m", 0.032, TRILOCK),
  },
  speedGate: {
    width: AutoMovieArchetypeDraw.value("m", 0.106, SPEEDLANE),
    height: AutoMovieArchetypeDraw.value("m", 1.035, SPEEDLANE),
    length: AutoMovieArchetypeDraw.value("m", 1.776, SPEEDLANE),
    barrier: AutoMovieArchetypeDraw.value("m", 0.94, SPEEDLANE),
  },
};

export const GATE_CONSTANTS = { GATE_KINDS, GATE_UNITS, GATE_COLORS, GATE_BUILD, GATE_PASSAGES, GATE_REFERENCE, GATE_BANDS };
