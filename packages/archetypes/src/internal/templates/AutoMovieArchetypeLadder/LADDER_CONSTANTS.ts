import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeLadder } from "../../../templates/architecture/AutoMovieArchetypeLadder";

const OSHA = {
  type: "web" as const,
  title: "29 CFR 1926.1053 ladders",
  address: "https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053" as const,
};
const SHARED: Readonly<Record<"spacing", IAutoMovieModelBand>> = {
  spacing: AutoMovieArchetypeDraw.band("m", 0.25, 0.36, { ...OSHA, reads: "(b)(2), rungs 10 to 14 in (25 to 36 cm) apart" }),
};

const LADDER_KINDS = ["fixed", "leaning"] as const;
const LADDER_COLOR = "#b9bcc0";
const LADDER_LEANS: Readonly<Record<AutoMovieArchetypeLadder.Kind, number>> = { fixed: 0, leaning: 0.25 };
const LADDER_UNITS: Readonly<
  Record<"rungs" | "spacing" | "width" | "rungDiameter" | "mass" | "lean", AutoMovieModelUnit>
> = {
  rungs: "", spacing: "m", width: "m", rungDiameter: "m", mass: "kg", lean: "",
};
const LADDER_BANDS: Readonly<Record<AutoMovieArchetypeLadder.Kind, Readonly<Record<"spacing", IAutoMovieModelBand>>>> = {
  fixed: SHARED,
  leaning: SHARED,
};

export const LADDER_CONSTANTS = { LADDER_KINDS, LADDER_COLOR, LADDER_LEANS, LADDER_UNITS, LADDER_BANDS };
