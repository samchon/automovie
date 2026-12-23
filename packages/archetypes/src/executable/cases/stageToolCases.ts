import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "../../models/props/equipment/AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { refusalCases } from "./internal/refusalCases";

/** A longer thrower of an author's own sizes. */
function ownAtlatl(change: Partial<AutoMovieArchetypeStageAtlatl.IParams>) {
  return AutoMovieArchetypeStageAtlatl.create({
    ...LONG_TOOL_INPUTS.atlatl,
    length: 0.8,
    width: 0.045,
    thickness: 0.016,
    gripSetback: 0.14,
    spurSetback: 0.05,
    spurRise: 0.009,
    spurLength: 0.03,
    spurWidth: 0.01,
    mass: 0.31,
    ...change,
  });
}

/** A shorter sling of an author's own sizes. */
function ownSling(change: Partial<AutoMovieArchetypeStageSling.IParams>) {
  return AutoMovieArchetypeStageSling.create({
    ...LONG_TOOL_INPUTS.sling,
    length: 1.3,
    shaftDiameter: 0.008,
    pouchLength: 0.2,
    pouchWidth: 0.07,
    loop: 0.03,
    knot: 0.02,
    mass: 0.11,
    ...change,
  });
}

/** The atlatl's spur stands its setback from the far end, its rise over the face. */
const SPUR_PROMISES: readonly IArchetypePromise[] = [
  {
    name: "the spur's point stands its setback short of the far end",
    read: {
      type: "distance",
      from: { site: "spur" },
      to: { parts: ["shaft"], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "spurSetback" } },
    within: 1e-9,
  },
  {
    name: "the spur's point stands its rise above the shaft's face",
    read: {
      type: "distance",
      from: { parts: ["shaft"], align: { z: "max" } },
      to: { site: "spur" },
      along: "z",
    },
    equals: { read: { type: "dimension", id: "spurRise" } },
    within: 1e-9,
  },
  {
    name: "the spur is as wide as stated",
    read: { type: "extent", parts: ["spur"], along: "x" },
    equals: { read: { type: "dimension", id: "spurWidth" } },
    within: 1e-9,
  },
];

/** One inch, metres. */
const INCH: number = 0.0254;

/** One pound, kilograms. */
const POUND: number = 0.45359237;

/** A staff tool: how long it is, what it weighs and how thick its staff is. */
function staffPromises(
  length: number,
  pounds: number,
  staff: boolean,
): IArchetypePromise[] {
  return [
    {
      name: "it is its drill-book length",
      read: { type: "extent", along: "y" },
      equals: length * INCH,
      within: 1e-9,
    },
    {
      name: "it weighs its drill-book weight",
      read: { type: "mass" },
      equals: pounds * POUND,
      within: 1e-9,
    },
    ...(staff
      ? [
          {
            name: "its staff is 1.5 in through",
            read: {
              type: "extent" as const,
              parts: ["staff"],
              along: "x" as const,
            },
            equals: 1.5 * INCH,
            within: 1e-9,
          },
        ]
      : []),
  ];
}

/** The stage tools: throwing sticks and slings, and a field gun's implements. */
export const stageToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "stage-atlatl": {
    create: () => AutoMovieArchetypeStageAtlatl.create(LONG_TOOL_INPUTS.atlatl, 1),
    promises: [
      {
        name: "the atlatl is its stated length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the atlatl weighs its stated mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      ...SPUR_PROMISES,
    ],
  },
  "stage-atlatl-of-an-authors-sizes": {
    create: () => ownAtlatl({}),
    promises: [
      {
        name: "the atlatl is its stated length",
        read: { type: "extent", along: "y" },
        equals: 0.8,
        within: 1e-9,
      },
      {
        name: "the handle runs to its stated setback",
        read: { type: "size", site: "grip", of: "length" },
        equals: 0.14,
        within: 1e-9,
      },
      ...SPUR_PROMISES,
    ],
  },
  ...refusalCases(ownAtlatl, {
    "stage-atlatl-with-its-spur-on-the-handle": [
      { length: 0.18 },
      "The spur stands beyond the handle.",
    ],
    "stage-atlatl-with-a-spur-past-its-end": [
      { spurLength: 0.06 },
      "The spur ends on the shaft.",
    ],
    "stage-atlatl-with-a-spur-wider-than-its-shaft": [
      { spurWidth: 0.05 },
      "The spur stands on the shaft.",
    ],
  }),
  "stage-sling-of-an-authors-sizes": {
    create: () => ownSling({}),
    promises: [
      {
        name: "the pouch is its stated length",
        read: { type: "extent", parts: ["pouch"], along: "z" },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the pouch is its stated width",
        read: { type: "extent", parts: ["pouch"], along: "x" },
        equals: 0.07,
        within: 1e-9,
      },
      {
        name: "the sling weighs its stated mass",
        read: { type: "mass" },
        equals: 0.11,
        within: 1e-9,
      },
    ],
  },
  ...refusalCases(ownSling, {
    "stage-sling-with-cords-too-short-to-meet": [
      { pouchLength: 0.7 },
      "Each cord reaches from its end of the pouch to above the middle.",
    ],
  }),
  "stage-sling": {
    create: () => AutoMovieArchetypeStageSling.create(LONG_TOOL_INPUTS.sling, 1),
    promises: [
      {
        name: "Finney's sling is 1.78 m long",
        read: { type: "dimension", id: "length" },
        equals: 1.78,
        within: 1e-9,
      },
      {
        name: "Finney's sling has a 4 cm pouch",
        read: { type: "dimension", id: "pouchWidth" },
        equals: 0.04,
        within: 1e-9,
      },
      {
        name: "the sling weighs its stated mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  "stage-sponge-rammer": {
    create: () => AutoMovieArchetypeStageSpongeRammer.create(LONG_TOOL_INPUTS.spongeRammer, 1),
    promises: staffPromises(77, 4.5, true),
  },
  "stage-worm": {
    create: () => AutoMovieArchetypeStageWorm.create(LONG_TOOL_INPUTS.worm, 1),
    promises: staffPromises(72, 3.6, true),
  },
  "stage-trail-handspike": {
    create: () => AutoMovieArchetypeStageTrailHandspike.create(LONG_TOOL_INPUTS.trailHandspike, 1),
    promises: staffPromises(53, 7.25, false),
  },
  "stage-priming-wire": {
    create: () => AutoMovieArchetypeStagePrimingWire.create({ location: { file: "src/executable/cases/stageToolCases.ts", line: 108, column: 19 },  ...TOOL_INPUTS.primingWire }, 1),
    promises: [
      {
        name: "the ring stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["ring"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the ring is 2 in across",
        read: { type: "extent", parts: ["ring"], along: "y" },
        equals: 2 * INCH,
        within: 1e-9,
      },
      {
        name: "the stem rises from the ring to the 10 in point",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["stem"], align: { y: "max" } },
          along: "y",
        },
        equals: 10 * INCH,
        within: 1e-9,
      },
      {
        name: "the wire is 0.175 in thick",
        read: { type: "extent", parts: ["stem"], along: "x" },
        equals: 0.175 * INCH,
        within: 1e-9,
      },
      {
        name: "the face is at the stem's tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: 10 * INCH,
        within: 1e-9,
      },
      {
        name: "the grip takes the wire",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.175 * INCH,
        within: 1e-9,
      },
    ],
  },
};
