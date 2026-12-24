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
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** An open string of a violin touches neither the board under it nor its neighbour. */
const violinStrings: readonly IArchetypePromise[] = [1, 2, 3, 4].flatMap((n) => [
  {
    name: `string${n} runs clear of the fingerboard`,
    read: { type: "gap", from: [`string${n}`], to: ["fingerboard"] },
    least: 0.0005,
  } satisfies IArchetypePromise,
  ...(n === 4
    ? []
    : [{
        name: `string${n} runs clear of the next`,
        read: { type: "gap", from: [`string${n}`], to: [`string${n + 1}`] },
        least: 0.002,
      } satisfies IArchetypePromise]),
]);

/** The instruments played with the hands. */
export const instrumentCases: Readonly<Record<string, IArchetypeCase>> = {
  "instrument-dispatch-violin": {
    create: () => AutoMovieArchetypeInstrument.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 34, column: 19 }, ...INSTRUMENT_INPUTS.violin }, 1),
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
    create: () => AutoMovieArchetypeInstrument.createCymbal({ location: { file: "src/executable/cases/instrumentCases.ts", line: 55, column: 19 }, ...CYMBAL_INPUTS, id: "cymbal" }),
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
    create: () => AutoMovieArchetypeInstrument.createDrumstick({ location: { file: "src/executable/cases/instrumentCases.ts", line: 104, column: 19 }, ...DRUMSTICK_INPUTS, id: "stick" }),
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
    create: () => AutoMovieArchetypeInstrument.createViolinBow({ location: { file: "src/executable/cases/instrumentCases.ts", line: 132, column: 19 }, ...VIOLIN_BOW_INPUTS, id: "bow" }),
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
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 159, column: 19 }, ...INSTRUMENT_INPUTS.violin }, 1),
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
    create: () => AutoMovieArchetypeSideDrum.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 186, column: 19 }, ...INSTRUMENT_INPUTS.sideDrum }, 1),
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
  "instrument-violin-half": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 207, column: 19 }, size: "1/2", scroll: 0.08, mass: 0.35 }, 1),
    promises: [
      {
        name: "the half-size belly is as long as the table's body",
        read: { type: "extent", parts: ["belly"], along: "x" },
        equals: 0.32,
        within: 0.002,
      },
      {
        name: "its bridge stands the string's length from the nut",
        read: { type: "distance", from: { parts: ["bridge"] }, to: { parts: ["nut"], align: { x: "min" } }, along: "x" },
        equals: 0.287,
        within: 1e-6,
      },
      ...violinStrings,
    ],
  },
  "instrument-violin-of-its-author": {
    create: () => AutoMovieArchetypeViolin.create({
      location: { file: "src/executable/cases/instrumentCases.ts", line: 226, column: 19 }, ...INSTRUMENT_INPUTS.violin, lowerBout: 0.215, rib: 0.034, bridgeHeight: 0.036,
      build: { soundHole: { across: 0.34, width: 0.05, length: 0.22 } },
    }, 1),
    promises: [
      {
        name: "the belly is as wide as its author states",
        read: { type: "extent", parts: ["belly"], along: "z" },
        equals: 0.215,
        within: 0.002,
      },
      ...violinStrings,
    ],
  },
  "instrument-violin-peg-turned": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 240, column: 19 }, ...INSTRUMENT_INPUTS.violin }, 1),
    state: travelEndState("string2Peg"),
    promises: [travelPromise("string2Peg"), ...violinStrings],
  },
  "instrument-violin-flat-board": {
    create: () => AutoMovieArchetypeViolin.create({
      location: { file: "src/executable/cases/instrumentCases.ts", line: 246, column: 19 }, ...INSTRUMENT_INPUTS.violin,
      build: { neck: { board: 0.29, flare: 1.755, length: 0.826, projection: 1.1 } },
    }, 1),
    refused: "enters",
  },
  "instrument-violin-wide-waist": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 252, column: 19 }, ...INSTRUMENT_INPUTS.violin, waist: 0.16 }, 1),
    refused: "The waist is narrower than the upper bout.",
  },
  "instrument-guitar-left-handed": {
    create: () => AutoMovieArchetypeGuitar.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 256, column: 19 }, ...INSTRUMENT_INPUTS.guitar, handed: "left" }, 1),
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
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 271, column: 19 }, ...INSTRUMENT_INPUTS.violin, handed: "left" }, 1),
    promises: [
      {
        name: "the highest string lies on the -Z edge",
        read: { type: "distance", from: { site: "string1" }, to: { site: "string4" }, along: "z" },
        least: 0.01,
      },
    ],
  },
  "instrument-guitar": {
    create: () => AutoMovieArchetypeGuitar.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 281, column: 19 }, ...INSTRUMENT_INPUTS.guitar }, 1),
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
