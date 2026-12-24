import { AutoMovieGeometryMath } from "@automovie/geometry";
import { CYMBAL_INPUTS } from "./internal/CYMBAL_INPUTS";
import { DRUMSTICK_INPUTS } from "./internal/DRUMSTICK_INPUTS";
import { INSTRUMENT_INPUTS } from "./internal/INSTRUMENT_INPUTS";
import { VIOLIN_BOW_INPUTS } from "./internal/VIOLIN_BOW_INPUTS";
import { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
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
    create: () => AutoMovieArchetypeCymbal.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 55, column: 19 }, ...CYMBAL_INPUTS, id: "cymbal" }),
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
        name: "the plate rests on its felt; its height is a scenic setting inside Yamaha's CS650A range, not a figure the source states",
        read: {
          type: "distance",
          from: { parts: ["felt"], align: { y: "max" } },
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
    create: () => AutoMovieArchetypeDrumstick.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 104, column: 19 }, ...DRUMSTICK_INPUTS, id: "stick" }),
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
        name: "the shoulder leaves the shaft at the shaft's own thickness",
        read: { type: "extent", parts: ["neck"], along: "z" },
        equals: { read: { type: "extent", parts: ["shaft"], along: "z" } },
        within: 1e-3,
      },
      {
        name: "the shoulder starts on the shaft's end",
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { y: "max" } },
          to: { parts: ["neck"], align: { y: "min" } },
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
    create: () => AutoMovieArchetypeViolinBow.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 132, column: 19 }, ...VIOLIN_BOW_INPUTS, id: "bow" }),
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
    faults: "enters",
  },
  "instrument-violin-wide-waist": {
    create: () => AutoMovieArchetypeViolin.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 252, column: 19 }, ...INSTRUMENT_INPUTS.violin, waist: 0.16 }, 1),
    faults: "The waist is narrower than the upper bout.",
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
  "instrument-cymbal-struck-down": {
    create: () => AutoMovieArchetypeInstrument.createCymbal({ location: { file: "src/executable/cases/instrumentCases.ts", line: 357, column: 19 }, ...CYMBAL_INPUTS, diameter: 0.51, tilt: 9, felt: 0.012 }),
    state: travelEndState("tilt"),
    promises: [
      travelPromise("tilt"),
      {
        name: "the struck edge falls below the bell's foot",
        read: { type: "distance", from: { site: "edge" }, to: { parts: ["felt"], align: { y: "max" } }, along: "y" },
        least: 0.03,
      },
      {
        name: "the rocking plate stays off the mast",
        read: { type: "gap", from: ["plate"], to: ["mast"] },
        least: 0.005,
      },
    ],
  },
  "instrument-cymbal-on-its-mast": {
    create: () => AutoMovieArchetypeInstrument.createCymbal({ location: { file: "src/executable/cases/instrumentCases.ts", line: 374, column: 19 }, ...CYMBAL_INPUTS, tilt: 40, felt: 0.002 }),
    faults: "enters",
  },
  "instrument-drumstick-of-its-author": {
    create: () => AutoMovieArchetypeInstrument.createDrumstick({ location: { file: "src/executable/cases/instrumentCases.ts", line: 378, column: 19 }, ...DRUMSTICK_INPUTS, length: 0.43, diameter: 0.016, mass: 0.062 }),
    promises: [
      {
        name: "the stick is as long as its author states",
        read: { type: "extent", along: "y" },
        equals: 0.43,
        within: 1e-9,
      },
      {
        name: "the hand closes round the shaft's axis",
        read: { type: "distance", from: { parts: ["shaft"], align: { z: "center" } }, to: { site: "grip" }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the hand closes on the shaft's own thickness",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.016,
        within: 1e-9,
      },
    ],
  },
  "instrument-violin-bow-half": {
    create: () => AutoMovieArchetypeInstrument.createViolinBow({ location: { file: "src/executable/cases/instrumentCases.ts", line: 401, column: 19 }, ...VIOLIN_BOW_INPUTS, length: 0.62, hair: 0.53, head: 0.021, mass: 0.05 }),
    promises: [
      {
        name: "the bow is as long as its author states",
        read: { type: "extent", along: "x" },
        equals: 0.62,
        within: 1e-9,
      },
      {
        name: "the hair hangs free under the stick",
        read: { type: "gap", from: ["ribbon"], to: ["stick"] },
        least: 0.01,
      },
    ],
  },
  "instrument-side-drum-of-its-author": {
    create: () => AutoMovieArchetypeSideDrum.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 417, column: 19 }, diameter: 0.33, depth: 0.14, mass: 3.2, build: { snares: { count: 20, long: 0.9, wide: 0.3, thick: 0.003 } } }, 1),
    promises: [
      {
        name: "the drum is as deep from skin to skin as its author states",
        read: { type: "extent", parts: ["shell", "shellHead", "shellResonant"], along: "y" },
        equals: 0.14,
        within: 1e-9,
      },
      {
        name: "the drum stands on its lower hoop",
        read: { type: "distance", from: { at: {} }, to: { parts: ["shellResonantHoop"], align: { y: "min" } }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a rod draws one hoop toward the other",
        read: { type: "gap", from: ["rod1"], to: ["shellHoop", "shellResonantHoop"] },
        most: 0.001,
      },
      {
        name: "a rod goes through its lug",
        read: { type: "gap", from: ["rod3"], to: ["lug3"] },
        most: 0.001,
      },
      {
        name: "the snares lie against the lower skin",
        read: { type: "distance", from: { parts: ["snare1"], align: { y: "max" } }, to: { parts: ["shellResonant"], align: { y: "min" } }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the snares hang clear of the floor",
        read: { type: "distance", from: { at: {} }, to: { parts: ["snare10"], align: { y: "min" } }, along: "y" },
        least: 0.001,
      },
    ],
  },
  "instrument-side-drum-roped": {
    create: () => AutoMovieArchetypeSideDrum.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 466, column: 19 }, ...INSTRUMENT_INPUTS.sideDrum, build: { rods: null } }, 1),
    promises: [
      {
        name: "without rods the drum ends at its hoops",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "extent", along: "z", parts: ["shellHoop"] } },
        within: 1e-9,
      },
    ],
  },
  "instrument-side-drum-crowded-snares": {
    create: () => AutoMovieArchetypeSideDrum.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 445, column: 19 }, ...INSTRUMENT_INPUTS.sideDrum, build: { snares: { count: 30, long: 0.9, wide: 0.1, thick: 0.005 } } }, 1),
    faults: "enters",
  },
  "instrument-upright-piano-shut": {
    create: () => AutoMovieArchetypeUprightPiano.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 449, column: 19 }, ...INSTRUMENT_INPUTS.uprightPiano }, 1),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      {
        name: "the piano is as wide as its author states",
        read: { type: "extent", along: "x" },
        equals: 1.53,
        within: 1e-9,
      },
      {
        name: "the piano is as high as its author states",
        read: { type: "extent", along: "y" },
        equals: 1.21,
        within: 1e-9,
      },
      {
        name: "the white keys end where the piano's stated depth does",
        read: { type: "distance", from: { at: {} }, to: { parts: ["whiteKeyBoth6"], align: { z: "max" } }, along: "z" },
        equals: 0.61,
        within: 1e-9,
      },
      {
        name: "the shut fallboard lies on the black keys",
        read: { type: "distance", from: { parts: ["blackKey5"], align: { y: "max" } }, to: { parts: ["fallboard"], align: { y: "min" } }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a raised key's side stands clear of the black key beside it",
        read: { type: "gap", from: ["blackKey5"], to: ["whiteKeyRight4", "whiteKeyBoth6"] },
        least: 0.0009,
      },
      {
        name: "the case is hollow between its back and its front",
        read: { type: "gap", from: ["back"], to: ["upper-panel"] },
        least: 0.3,
      },
    ],
  },
  "instrument-upright-piano-open": {
    create: () => AutoMovieArchetypeUprightPiano.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 494, column: 19 }, ...INSTRUMENT_INPUTS.uprightPiano }, 1),
    state: travelEndState("topLid"),
    promises: [
      travelPromise("topLid"),
      {
        name: "the open lid stays in front of the wall behind the piano",
        read: { type: "distance", from: { at: {} }, to: { parts: ["top-lid"], align: { z: "min" } }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "instrument-upright-piano-of-its-author": {
    create: () => AutoMovieArchetypeUprightPiano.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 508, column: 19 }, ...INSTRUMENT_INPUTS.uprightPiano, width: 1.05, height: 1.05, build: { keys: 61, lowest: 36, pedals: 1 } }, 1),
    promises: [
      {
        name: "five octaves and a key lie side by side",
        read: { type: "extent", parts: ["whiteKeyRight1", "whiteKeyWhole61"], along: "x" },
        // 36 sevenths of an octave of 0.165 m, less the gap of 1 mm.
        equals: (36 * 0.165) / 7 - 0.001,
        within: 1e-9,
      },
      {
        name: "the piano is as high as its author states",
        read: { type: "extent", along: "y" },
        equals: 1.05,
        within: 1e-9,
      },
    ],
  },
  "instrument-upright-piano-crowded-pedals": {
    create: () => AutoMovieArchetypeUprightPiano.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 526, column: 19 }, ...INSTRUMENT_INPUTS.uprightPiano, build: { pedals: 3 }, pedal: { ...INSTRUMENT_INPUTS.uprightPiano.pedal, right: 0.04 } }, 1),
    faults: "enters",
  },
  "instrument-bugle-of-its-author": {
    create: () => AutoMovieArchetypeInstrument.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 449, column: 19 }, kind: "bugle", length: 0.45, bell: 0.15, mass: 0.8, tube: 0.012, flare: 0.09 }),
    promises: [
      {
        name: "the bugle is as long from rim to rim as its author states",
        read: { type: "extent", along: "x" },
        equals: 0.45,
        within: 1e-9,
      },
      {
        name: "the lips meet the bugle's rear end",
        read: { type: "distance", from: { site: "mouthpiece" }, to: { parts: ["bell"], align: { x: "max" } }, along: "x" },
        equals: 0.45,
        within: 1e-9,
      },
      {
        name: "the mouthpiece faces back at the player",
        read: { type: "angle", from: { site: "mouthpiece", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "a hand fits between the grip and the folded run",
        read: { type: "gap", from: ["run-upper"], to: ["run-middle"] },
        least: 0.04,
      },
    ],
  },
  "instrument-bugle-shut-fold": {
    create: () => AutoMovieArchetypeInstrument.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 477, column: 19 }, ...INSTRUMENT_INPUTS.bugle, build: { fold: 0.08 } }),
    faults: "The folded run lies beside the bell's.",
  },
  "instrument-guitar-of-its-author": {
    create: () => AutoMovieArchetypeGuitar.create({
      location: { file: "src/executable/cases/instrumentCases.ts", line: 481, column: 19 }, ...INSTRUMENT_INPUTS.guitar, scale: 0.63, nut: 0.048, saddle: 0.058, bodyLength: 0.49, bodyWidth: 0.37,
      build: { joint: 12, frets: 19, upperBout: 0.76, waist: 0.64, soundHole: { wide: 0.23, up: 0.66 } },
    }, 1),
    promises: [
      {
        name: "the belly is as wide as its author states",
        read: { type: "extent", parts: ["belly"], along: "z" },
        equals: 0.37,
        within: 0.002,
      },
      {
        name: "the neck reaches half the strings' length to a joint at the twelfth fret",
        read: { type: "extent", parts: ["neck"], along: "x" },
        equals: 0.315,
        within: 1e-9,
      },
      {
        name: "the bridge stands behind the sound hole, clear of the board",
        read: { type: "gap", from: ["bridge"], to: ["fingerboard"] },
        least: 0.12,
      },
      {
        name: "the nineteenth fret lies on the board",
        read: { type: "distance", from: { parts: ["fingerboard"], align: { x: "min" } }, to: { site: "fret19" }, along: "x" },
        least: 0.01,
      },
      {
        name: "the outer strings run clear of the board",
        read: { type: "gap", from: ["string1", "string6"], to: ["fingerboard"] },
        least: 0.0015,
      },
      {
        name: "the headstock hangs above the floor the guitar lies on",
        read: { type: "distance", from: { at: {} }, to: { parts: ["headstock"], align: { y: "min" } }, along: "y" },
        least: 0.02,
      },
    ],
  },
  "instrument-guitar-peg-turned": {
    create: () => AutoMovieArchetypeGuitar.create({ location: { file: "src/executable/cases/instrumentCases.ts", line: 521, column: 19 }, ...INSTRUMENT_INPUTS.guitar }, 1),
    state: travelEndState("string4Peg"),
    promises: [travelPromise("string4Peg")],
  },
  "instrument-guitar-flat-saddle": {
    create: () => AutoMovieArchetypeGuitar.create({
      location: { file: "src/executable/cases/instrumentCases.ts", line: 526, column: 19 }, ...INSTRUMENT_INPUTS.guitar,
      build: { strings: { ...AutoMovieArchetypeGuitar.BUILD.strings, saddle: 0.01 } },
    }, 1),
    faults: "enters",
  },
};
