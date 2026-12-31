import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH, MILLIMETRE } = AutoMovieArchetypeUnits;
const TOWER = { type: "web" as const, title: "Perlick, Air Cooled Tee Towers specification Z2459, EA2110", address: "https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf" as const };
const FAUCET = { type: "web" as const, title: "Micro Matic, 4933 standard faucet drawing", address: "https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf" as const };

const BEER_TAP_COLORS = { tower: "#c9ccd1", faucets: "#c9ccd1" } as const;
const BEER_TAP_UNITS: Readonly<Record<
  | "height" | "columnDiameter" | "baseDiameter" | "headDiameter" | "spacing"
  | "faucetLength" | "faucetOut" | "faucetDrop" | "studRise"
  | "plate" | "bodyWidth" | "studWidth" | "headWidth" | "pull" | "mass",
  AutoMovieModelUnit
>> = {
  height: "m", columnDiameter: "m", baseDiameter: "m", headDiameter: "m", spacing: "m",
  faucetLength: "m", faucetOut: "m", faucetDrop: "m", studRise: "m",
  plate: "m", bodyWidth: "m", studWidth: "m", headWidth: "m", pull: "degrees", mass: "kg",
};
const BEER_TAP_BANDS: Readonly<Record<
  "height" | "columnDiameter" | "baseDiameter" | "headDiameter" | "spacing" | "faucetLength" | "faucetOut" | "faucetDrop" | "studRise",
  IAutoMovieModelValue
>> = {
  height: AutoMovieArchetypeDraw.value("m", (12 + 15 / 16) * INCH, TOWER),
  columnDiameter: AutoMovieArchetypeDraw.value("m", (4 + 5 / 8) * INCH, TOWER),
  baseDiameter: AutoMovieArchetypeDraw.value("m", 6 * INCH, TOWER),
  headDiameter: AutoMovieArchetypeDraw.value("m", (6 + 7 / 16) * INCH, TOWER),
  spacing: AutoMovieArchetypeDraw.value("m", 5.5 * INCH, TOWER),
  faucetLength: AutoMovieArchetypeDraw.value("m", 62.67 * MILLIMETRE, FAUCET),
  faucetOut: AutoMovieArchetypeDraw.value("m", 44.03 * MILLIMETRE, FAUCET),
  faucetDrop: AutoMovieArchetypeDraw.value("m", 42.15 * MILLIMETRE, FAUCET),
  studRise: AutoMovieArchetypeDraw.value("m", 97.64 * MILLIMETRE, FAUCET),
};
const BEER_TAP_REFERENCE = { plate: 0.01, bodyWidth: 0.025, studWidth: 0.01, headWidth: 0.305, pull: 40, mass: 5 } as const;

export const BEER_TAP_CONSTANTS = { BEER_TAP_COLORS, BEER_TAP_UNITS, BEER_TAP_BANDS, BEER_TAP_REFERENCE };
