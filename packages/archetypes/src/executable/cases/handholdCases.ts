import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";

const IN: number = AutoMovieArchetypeUnits.INCH;

/** A pole and an overhead rail stand at the Duluth specification's 70 in. */
export const handholdCases: Readonly<Record<string, IArchetypeCase>> = {
  "handhold-pole-70-in": {
    create: () =>
      AutoMovieArchetypeHandhold.create(
        {
          location: { file: "src/executable/cases/handholdCases.ts", line: 13, column: 7 },
          ...BUILDING_INPUTS.pole,
        },
        3,
      ),
    promises: [
      {
        name: "the pole rises 70 in",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 70 * IN,
        within: 1e-3,
      },
      {
        name: "the pole is 70 in long",
        read: { type: "size", site: "pole", of: "length" },
        equals: 70 * IN,
        within: 1e-3,
      },
    ],
  },
  "handhold-strap-rail-70-in": {
    create: () =>
      AutoMovieArchetypeHandhold.create(
        {
          location: { file: "src/executable/cases/handholdCases.ts", line: 41, column: 7 },
          ...BUILDING_INPUTS.strap,
        },
        3,
      ),
    promises: [
      {
        name: "the overhead rail stands 70 in up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rail" },
          along: "y",
        },
        equals: 70 * IN,
        within: 1e-3,
      },
      {
        name: "a strap hangs below the rail",
        read: {
          type: "distance",
          from: { site: "rail" },
          to: { site: "strap" },
          along: "y",
        },
        most: 0,
      },
    ],
  },
  "handhold-climbing-hold-ledge": {
    create: () => AutoMovieArchetypeClimbingHold.create({}, 3),
    promises: [
      {
        name: "the ledge stands out from the wall by its depth",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" } },
      },
      {
        name: "the ledge rises its drawn height from its foot on the wall",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "rise" } },
      },
      {
        name: "the hand hooks the top front edge of the ledge",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "max", z: "max" } },
          to: { site: "grip" },
        },
        equals: 0,
      },
      {
        name: "the hooking hand faces out from the wall",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the toe stands on the ledge's top",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "max" } },
          to: { site: "toe" },
        },
        equals: 0,
      },
      {
        name: "the grip runs the ledge's whole width",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", along: "x" } },
      },
    ],
  },
  "handhold-climbing-hold-narrow": {
    create: () => AutoMovieArchetypeClimbingHold.create({ width: AutoMovieArchetypeClimbingHold.BANDS.width.minimum }, 3),
    promises: [
      {
        name: "the narrowest hold keeps its band's least width",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
      },
    ],
  },
  "handhold-climbing-hold-too-deep": {
    create: () => AutoMovieArchetypeClimbingHold.create({ depth: 2 * AutoMovieArchetypeClimbingHold.BANDS.depth.maximum }, 3),
    refused: true,
  },
};
