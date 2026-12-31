import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const HB2 = { type: "web" as const, title: "BS EN 1340 half-battered HB2 kerb", address: "https://www.marshalls.co.uk/" as const };
const IRC = { type: "web" as const, title: "IRC stair step maximums", address: "https://codes.iccsafe.org/" as const };
const UPSTAND = { type: "web" as const, title: "Road kerb upstand range", address: "https://www.gov.uk/" as const };

const KERB_COLOR = "#9a9a96";
const KERB_FORMS = {
  kerb: { name: "kerb", bedded: true, color: KERB_COLOR },
  step: { name: "step", bedded: false, color: "#b8b2a7" },
} as const;
const KERB_UNITS: Readonly<Record<"height" | "unitHeight" | "depth" | "length" | "batterWidth" | "batterHeight" | "mass", AutoMovieModelUnit>> = {
  height: "m", unitHeight: "m", depth: "m", length: "m", batterWidth: "m", batterHeight: "m", mass: "kg",
};
const KERB_BANDS: Readonly<Record<"kerb" | "step", Readonly<Partial<Record<keyof typeof KERB_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  kerb: {
    height: AutoMovieArchetypeDraw.band("m", 0.1, 0.15, UPSTAND),
    unitHeight: AutoMovieArchetypeDraw.value("m", 0.255, { ...HB2, reads: "the bedded part included" }),
    depth: AutoMovieArchetypeDraw.value("m", 0.125, HB2),
    length: AutoMovieArchetypeDraw.value("m", 0.915, HB2),
    mass: AutoMovieArchetypeDraw.value("kg", 72, { ...HB2, reads: "whole unit including the bedded part" }),
  },
  step: {
    height: AutoMovieArchetypeDraw.value("m", 0.196, { ...IRC, reads: "the riser's limit, which the model takes" }),
    depth: AutoMovieArchetypeDraw.value("m", 0.254, { ...IRC, reads: "the tread's limit, which the model takes" }),
  },
};
const KERB_REFERENCE = {
  kerb: { height: 0.125, unitHeight: 0.255, depth: 0.125, length: 0.915, mass: 72 },
  step: { height: 0.196, depth: 0.254, length: 1, mass: 60 },
} as const;

export const KERB_CONSTANTS = { KERB_COLOR, KERB_FORMS, KERB_UNITS, KERB_BANDS, KERB_REFERENCE };
