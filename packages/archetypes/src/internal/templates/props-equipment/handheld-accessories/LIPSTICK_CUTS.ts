import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";

// Drop across one radius at each oblique section, from the base to the 3:4 cut.
const FIRST = quotient<never>(9, 40);
const SECOND = quotient<never>(36, 77);
const END = quotient<never>(3, 4);
const radius = { dimension: "waxRadius" } as const;

/** Each section of the wax spans one radius in plan. Only its fall changes. */
export const LIPSTICK_CUTS = {
  units: {
    waxRadius: "m", firstFall: "m", secondFall: "m", endFall: "m",
    firstSpan: "m", secondSpan: "m", endSpan: "m",
  },
  laws: {
    waxRadius: scaled(0.5, { dimension: "tipDiameter" as const }),
    firstFall: scaled(FIRST, radius),
    secondFall: scaled(SECOND, radius),
    endFall: scaled(END, radius),
    firstSpan: { type: "distance", offsets: ["waxRadius", "firstFall"] },
    secondSpan: { type: "distance", offsets: ["waxRadius", "secondFall"] },
    endSpan: { type: "distance", offsets: ["waxRadius", "endFall"] },
  },
  sections: [
    { at: 0, slope: 0, span: "waxRadius" },
    { at: quotient<never>(1, 3), slope: FIRST, span: "firstSpan" },
    { at: quotient<never>(2, 3), slope: SECOND, span: "secondSpan" },
    { at: 1, slope: END, span: "endSpan" },
  ],
} as const;
