import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import type { IArchetypeCase } from "./IArchetypeCase";
import { partReaches } from "./internal/partReaches";

/** A small helicopter with three blades above, every size its author's. */
const ownHelicopter = (
  changes: Partial<AutoMovieArchetypeHelicopter.IParams> = {},
) =>
  AutoMovieArchetypeHelicopter.create({
    location: { file: "src/executable/cases/helicopterCases.ts", line: 9, column: 3 },
    ...AIR_INPUTS.helicopter,
    sizes: "specimen",
    length: 11,
    width: 1.4,
    height: 3.4,
    rotor: 9.4,
    tailRotor: 1.6,
    mass: 900,
    build: {
      mainRotor: { blades: 3, pitch: 12 },
      tailRotor: { blades: 2, left: 20, right: 15, gearing: 6, shaft: 0.03 },
      // The shorter cabin has its rear seats closer to their doors' hinges.
      seat: { ...AutoMovieArchetypeHelicopter.BUILD.seat, rearBehind: 0.2 },
    },
    ...changes,
  });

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
      {
        name: "the front seats stand abreast",
        read: {
          type: "distance",
          from: { site: "rightFrontSeat" },
          to: { site: "leftFrontSeat" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "helicopter-of-an-author": {
    create: () => ownHelicopter(),
    promises: [
      partReaches("rotor-hub", "y", "max", 3.4),
      partReaches("rotor-blade-0", "x", "max", 4.7),
      // The disc's middle, less a quarter of the chord behind the blade's axis.
      partReaches("tail-blade-0", "z", "center", -5.525),
      partReaches("cabin-left", "x", "max", 0.7),
    ],
  },
  "helicopter-with-its-lever-raised": {
    create: () => ownHelicopter(),
    state: { rightCollective: [25] },
    promises: [
      {
        name: "the blade's chord rises by the whole pitch",
        read: {
          type: "angle",
          from: { site: "mainBlade0", axis: "x" },
          to: "y",
        },
        equals: 78,
        within: 1e-6,
      },
    ],
  },
  "helicopter-specimen-without-a-rotor": {
    create: () => ownHelicopter({ rotor: undefined }),
    faults: "The specimen has a rotor.",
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
    faults: "Value outside Positive airframe measurement in metres.",
  },
};
