import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { MILLIMETRE } = AutoMovieArchetypeUnits;
const leverRow = (length: number, knob: number, arm: number, hub: number, bore: number, grams: number) => ({
  length: length * MILLIMETRE, knob: knob * MILLIMETRE, arm: arm * MILLIMETRE,
  hub: hub * MILLIMETRE, bore: bore * MILLIMETRE, mass: grams / 1000,
});

const CONTROL_LEVERS = {
  "63": leverRow(63, 20, 8, 16, 12, 32), "80": leverRow(80, 20, 9, 20, 14.5, 53),
  "100": leverRow(100, 25, 11, 25, 18.5, 100), "125": leverRow(125, 32, 15, 32, 24, 216),
  "160": leverRow(160, 40, 18, 40, 30, 415),
} as const;
const CONTROL_SELECTOR = { head: 28.5 * MILLIMETRE, proud: 27 * MILLIMETRE, turn: 45, mass: 0.04 } as const;
const CONTROL_DIAL = { bezel: 0.4, barLength: 0.94, barWidth: 0.26 } as const;
const CONTROL_UNITS: Readonly<Record<
  "height" | "length" | "knob" | "arm" | "hub" | "bore" | "rise" | "radius" | "head" | "proud" | "turn" | "reverse" | "mass",
  AutoMovieModelUnit
>> = {
  height: "m", length: "m", knob: "m", arm: "m", hub: "m", bore: "m",
  rise: "degrees", radius: "m", head: "m", proud: "m", turn: "degrees", reverse: "degrees", mass: "kg",
};
const CONTROL_COLORS = { lever: { lever: "#2b2b2e", knob: "#1d1d1d" }, dial: { head: "#1d1d1d", bar: "#e8e8e6" } } as const;
const CONTROL_BANDS: Readonly<Record<"height", IAutoMovieModelBand>> = {
  height: AutoMovieArchetypeDraw.band("m", 0.38, 1.22, {
    type: "web" as const,
    title: "2010 ADA Standards 309.3 and 308.2.1, operable parts within a forward reach range 15 in (380 mm) minimum and 48 in (1220 mm) maximum above the floor",
    address: "https://www.access-board.gov/ada/chapter/ch03/" as const,
  }),
};
const CONTROL_REFERENCE = { rise: 20 } as const;

export const CONTROL_CONSTANTS = { CONTROL_LEVERS, CONTROL_SELECTOR, CONTROL_DIAL, CONTROL_UNITS, CONTROL_COLORS, CONTROL_BANDS, CONTROL_REFERENCE };
