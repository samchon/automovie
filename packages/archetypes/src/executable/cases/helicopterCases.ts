import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The Robinson R44 II of its certificate data sheet. */
export const helicopterCases: Readonly<Record<string, IArchetypeCase>> = {
  "helicopter-r44-ii": {
    create: () => AutoMovieArchetypeHelicopter.create({}, 1),
    promises: [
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
};
