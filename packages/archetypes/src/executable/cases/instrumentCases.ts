import { AutoMovieGeometryMath } from "@automovie/geometry";
import { CYMBAL_INPUTS } from "./internal/CYMBAL_INPUTS";
import { DRUMSTICK_INPUTS } from "./internal/DRUMSTICK_INPUTS";
import { INSTRUMENT_INPUTS } from "./internal/INSTRUMENT_INPUTS";
import { VIOLIN_BOW_INPUTS } from "./internal/VIOLIN_BOW_INPUTS";
import { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The instruments played with the hands. */
export const instrumentCases: Readonly<Record<string, IArchetypeCase>> = {
  "instrument-dispatch-violin": {
    create: () => AutoMovieArchetypeInstrument.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 16, column: 19 }, ...INSTRUMENT_INPUTS.violin }, 1),
    promises: [
      {
        name: "the violin weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the strings lie across the neck, the highest on the +Z edge",
        read: {
          type: "distance",
          from: { site: "string4" },
          to: { site: "string1" },
          along: "z",
        },
        least: 0.01,
      },
    ],
  },
  "instrument-cymbal": {
    create: () => AutoMovieArchetypeInstrument.createCymbal({ location: { file: "src/executable/cases/instrumentCases.ts", line: 33, column: 19 }, ...CYMBAL_INPUTS, id: "cymbal" }),
    promises: [
      {
        name: "the stand rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the 16-inch plate spans its diameter",
        read: { type: "extent", parts: ["plate"], along: "x" },
        equals: 16 * 0.0254,
        within: 1e-9,
      },
      {
        name: "the plate rests on the mast's top; its height is a scenic setting inside Yamaha's CS650A range, not a figure the source states",
        read: {
          type: "distance",
          from: { parts: ["mast"], align: { y: "max" } },
          to: { parts: ["plate"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rim's edge contact faces up",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the bell rises from the raised centre of the plate; its rise is authored",
        read: {
          type: "distance",
          from: { parts: ["plate"], align: { y: "max" } },
          to: { parts: ["bell"], align: { y: "max" } },
          along: "y",
        },
        least: { read: { type: "extent", parts: ["plate"], along: "y" } },
      },
    ],
  },
  "instrument-drumstick": {
    create: () => AutoMovieArchetypeInstrument.createDrumstick({ location: { file: "src/executable/cases/instrumentCases.ts", line: 82, column: 19 }, ...DRUMSTICK_INPUTS, id: "stick" }),
    promises: [
      {
        name: "the 5A stick runs its 16-inch length along +Y from the butt",
        read: { type: "extent", along: "y" },
        equals: 16 * 0.0254,
        within: 1e-9,
      },
      {
        name: "the stick rests with its butt at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the bead's face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "instrument-violin-bow": {
    create: () => AutoMovieArchetypeInstrument.createViolinBow({ location: { file: "src/executable/cases/instrumentCases.ts", line: 110, column: 19 }, ...VIOLIN_BOW_INPUTS, id: "bow" }),
    promises: [
      {
        name: "the full-size bow is 745 mm long along +X",
        read: { type: "extent", along: "x" },
        equals: 0.745,
        within: 1e-9,
      },
      {
        name: "the bow weighs 61 g",
        read: { type: "mass" },
        equals: 0.061,
        within: 1e-9,
      },
      {
        name: "the hair contacts face down toward the string",
        read: {
          type: "angle",
          from: { site: "hairFrog", axis: "y" },
          to: "y",
        },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "instrument-violin": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 141, column: 19 }, ...INSTRUMENT_INPUTS.violin }, 1),
    promises: [
      {
        name: "the violin weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "an outer string is the scale long, a hair more for its slant",
        read: { type: "size", site: "string1", of: "length" },
        least: { read: { type: "dimension", id: "scale" } },
        most: { read: { type: "dimension", id: "scale" }, times: 1.02 },
      },
      {
        name: "the strings lie across the neck, the highest on the +Z edge",
        read: {
          type: "distance",
          from: { site: "string4" },
          to: { site: "string1" },
          along: "z",
        },
        least: 0.01,
      },
    ],
  },
  "instrument-side-drum": {
    create: () => AutoMovieArchetypeSideDrum.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 168, column: 19 }, ...INSTRUMENT_INPUTS.sideDrum }, 1),
    promises: [
      {
        name: "the side drum weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the batter head's face looks up",
        read: {
          type: "angle",
          from: { site: "head", axis: "y" },
          to: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "instrument-guitar-left-handed": {
    create: () => AutoMovieArchetypeGuitar.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 189, column: 19 }, ...INSTRUMENT_INPUTS.guitar, handed: "left" }, 1),
    promises: [
      {
        name: "the high string lies on the -Z edge",
        read: { type: "distance", from: { site: "string1" }, to: { site: "string6" }, along: "z" },
        least: 0.03,
      },
      {
        name: "the lap lies on the high string's side",
        read: { type: "distance", from: { site: "lap" }, to: { site: "string1" }, along: "z" },
        least: 0.03,
      },
    ],
  },
  "instrument-violin-left-handed": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 204, column: 19 }, ...INSTRUMENT_INPUTS.violin, handed: "left" }, 1),
    promises: [
      {
        name: "the highest string lies on the -Z edge",
        read: { type: "distance", from: { site: "string1" }, to: { site: "string4" }, along: "z" },
        least: 0.01,
      },
    ],
  },
  "instrument-guitar": {
    create: () => AutoMovieArchetypeGuitar.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 214, column: 19 }, ...INSTRUMENT_INPUTS.guitar }, 1),
    promises: [
      {
        name: "the guitar weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "an outer string is the scale long, a hair more for its slant",
        read: { type: "size", site: "string1", of: "length" },
        least: { read: { type: "dimension", id: "scale" } },
        most: { read: { type: "dimension", id: "scale" }, times: 1.001 },
      },
      {
        name: "the high string lies on the +Z edge, the low one across the neck from it",
        read: {
          type: "distance",
          from: { site: "string6" },
          to: { site: "string1" },
          along: "z",
        },
        least: 0.03,
      },
      {
        name: "the lap lies on the high string's side",
        read: {
          type: "distance",
          from: { site: "string1" },
          to: { site: "lap" },
          along: "z",
        },
        least: 0.03,
      },
      {
        name: "the twelfth fret's contact lies the equal-temperament distance below the first",
        read: {
          type: "distance",
          from: { site: "fret12" },
          to: { site: "fret1" },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "scale" },
          times: 0.4570713828,
        },
        within: 1e-6,
      },
      ...Array.from({ length: 20 }, (_, i) => i + 1).map(
        (n): IArchetypePromise => ({
          name: `fret${n}'s contact lies midway between fret ${n} and the one before it, below the nut`,
          read: {
            type: "distance",
            from: { site: `fret${n}` },
            to: { parts: ["neck"], align: { x: "max" } },
            along: "x",
          },
          equals: {
            read: { type: "dimension", id: "scale" },
            times: 1 - (AutoMovieGeometryMath.pow(2, -n / 12) + AutoMovieGeometryMath.pow(2, -(n - 1) / 12)) / 2,
          },
          within: 1e-6,
        }),
      ),
      {
        name: "an outer string leans from the neck's line by under a degree",
        read: {
          type: "angle",
          from: { site: "neck", axis: "x" },
          to: { site: "string1", axis: "x" },
        },
        most: 1,
      },
    ],
  },
};
