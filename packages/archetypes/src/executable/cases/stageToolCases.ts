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
    ],
  },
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
