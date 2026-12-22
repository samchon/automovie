import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The Robinson R44 II of its certificate data sheet. */
export const helicopterCases: Readonly<Record<string, IArchetypeCase>> = {
  "helicopter-r44-ii": {
    create: () =>
      AutoMovieArchetypeHelicopter.create(
        {
          location: { file: "src/executable/cases/helicopterCases.ts", line: 9, column: 7 },
          ...AIR_INPUTS.helicopter,
        },
        1,
      ),
    promises: [
      {
        name: "the top of the rotor hub meets the certified height",
        read: { type: "extent", parts: ["rotor-hub"], along: "y", end: "max" },
        equals: 3.28,
      },
      {
        name: "the main rotor turns about the body's upright",
        read: {
          type: "angle",
          from: { site: "mainRotor", axis: "y" },
          to: "y",
        },
        equals: 0,
      },
      {
        name: "the tail rotor turns about the body's width",
        read: {
          type: "angle",
          from: { site: "tailRotor", axis: "y" },
          to: "x",
        },
        equals: 0,
      },
    ],
  },
  "helicopter-zero-skid-radius": {
    create: () =>
      AutoMovieArchetypeHelicopter.create(
        {
          location: { file: "src/executable/cases/helicopterCases.ts", line: 44, column: 7 },
          ...AIR_INPUTS.helicopter,
          skidRadius: 0,
        },
        1,
      ),
    refused: "Value outside Positive airframe measurement in metres.",
  },
};
