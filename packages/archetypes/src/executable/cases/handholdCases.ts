import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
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
  "handhold-strap-swung": {
    create: () =>
      AutoMovieArchetypeHandhold.create(
        {
          location: { file: "src/executable/cases/handholdCases.ts", line: 41, column: 7 },
          ...BUILDING_INPUTS.strap,
          strap: "625 mm, 100 g",
        },
        3,
      ),
    state: { swing: 30 },
    promises: [
      {
        name: "a positive swing takes the grip toward +Z",
        read: {
          type: "distance",
          from: { site: "rail" },
          to: { site: "strap" },
          along: "z",
        },
        equals: 0.625 * Math.sin(Math.PI / 6),
        within: 1e-9,
      },
      {
        name: "a hand passes through the loop above its grip",
        read: {
          type: "crossings",
          from: { site: "strap", offset: { z: -0.05, y: -0.1 } },
          to: { site: "strap", offset: { z: -0.05, y: 0.1 } },
        },
        most: 0,
      },
    ],
  },
  "handhold-strap-specimen": {
    create: () =>
      AutoMovieArchetypeHandhold.create({
        location: { file: "src/executable/cases/handholdCases.ts", line: 41, column: 7 },
        kind: "strap",
        sizes: "specimen",
        height: 1.9,
        diameter: 0.034,
        length: 0.45,
        run: 0.5,
        tape: 0.025,
        mass: 0.12,
        build: { loop: 0.16, opening: 0.11 },
      }),
    promises: [
      {
        name: "the grip hangs at the author's height",
        read: { type: "distance", from: { at: {} }, to: { site: "strap" }, along: "y" },
        equals: 1.9 - 0.45,
        within: 1e-9,
      },
      {
        name: "the grip is as long as its author says",
        read: { type: "size", site: "strap", of: "length" },
        equals: 0.11,
        within: 1e-9,
      },
    ],
  },
  "handhold-pole-specimen": {
    create: () =>
      AutoMovieArchetypeHandhold.create({
        location: { file: "src/executable/cases/handholdCases.ts", line: 13, column: 7 },
        kind: "pole",
        sizes: "specimen",
        height: 2.2,
        diameter: 0.05,
        mass: 6,
      }),
    promises: [
      {
        name: "the pole reaches the author's height",
        read: { type: "extent", along: "y" },
        equals: 2.2,
        within: 1e-9,
      },
    ],
  },
  "handhold-climbing-hold-ledge": {
    create: () =>
      AutoMovieArchetypeClimbingHold.create(
        {
          location: {
            file: "src/executable/cases/handholdCases.ts",
            line: 72,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.climbingHold,
        },
        3,
      ),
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
    create: () =>
      AutoMovieArchetypeClimbingHold.create(
        {
          location: {
            file: "src/executable/cases/handholdCases.ts",
            line: 124,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.climbingHold,
          width: 0.05,
        },
        3,
      ),
    promises: [
      {
        name: "the narrow hold keeps its authored width",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
      },
    ],
  },
  "handhold-climbing-hold-long-rail": {
    create: () =>
      AutoMovieArchetypeClimbingHold.create({
        location: {
          file: "src/executable/cases/handholdCases.ts",
          line: 240,
          column: 7,
        },
        width: 0.6,
        rise: 0.03,
        depth: 0.02,
        mass: 0.5,
        color: "#d9a441",
      }),
    promises: [
      {
        name: "a rail is as long as its author says",
        read: { type: "extent", along: "x" },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "a rail is as shallow as its author says",
        read: { type: "extent", along: "z" },
        equals: 0.02,
        within: 1e-9,
      },
      {
        name: "the toe patch covers the rail's top",
        read: { type: "size", site: "toe", of: "depth" },
        equals: 0.02,
        within: 1e-9,
      },
    ],
  },
  "handhold-climbing-hold-volume": {
    create: () =>
      AutoMovieArchetypeClimbingHold.create({
        location: {
          file: "src/executable/cases/handholdCases.ts",
          line: 274,
          column: 7,
        },
        width: 0.4,
        rise: 0.35,
        depth: 0.25,
        mass: 4,
      }),
    promises: [
      {
        name: "the fingers hook the lip as high as the volume rises",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the lip stands out as far as the volume is deep",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "z",
        },
        equals: 0.25,
        within: 1e-9,
      },
    ],
  },
  "handhold-climbing-hold-too-deep": {
    create: () =>
      AutoMovieArchetypeClimbingHold.create(
        {
          location: {
            file: "src/executable/cases/handholdCases.ts",
            line: 133,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.climbingHold,
          depth: 0,
        },
        3,
      ),
    refused: "Value outside Author-supplied climbing hold depth",
  },
};
