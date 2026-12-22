import { PLUMBING_INPUTS } from "./internal/PLUMBING_INPUTS";
import { SANITARY_INPUTS } from "./internal/SANITARY_INPUTS";
import { AutoMovieArchetypeBathtub } from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeShower } from "../../models/architecture/interior/AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MM: number = AutoMovieArchetypeUnits.MILLIMETRE;

/** The facts that make each plumbing fixture right beyond what every model keeps. */
export const plumbingCases: Readonly<Record<string, IArchetypeCase>> = {
  "plumbing-beer-tap": {
    create: () => AutoMovieArchetypeBeerTap.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 19, column: 19 },  ...PLUMBING_INPUTS.beerTap }, 2),
    promises: [
      {
        name: "the tower stands 12 15/16 in tall (Perlick EA2110)",
        read: { type: "extent", along: "y" },
        equals: (12 + 15 / 16) * INCH,
        within: 1e-3,
      },
      {
        name: "the base is 6 in across (Perlick EA2110)",
        read: { type: "extent", parts: ["base"], along: "x" },
        equals: 6 * INCH,
        within: 1e-3,
      },
      {
        name: "the column is 4 5/8 in across (Perlick EA2110)",
        read: { type: "extent", parts: ["column"], along: "z" },
        equals: (4 + 5 / 8) * INCH,
        within: 1e-3,
      },
      {
        name: "the head is 6 7/16 in deep (Perlick EA2110)",
        read: { type: "extent", parts: ["head"], along: "z" },
        equals: (6 + 7 / 16) * INCH,
        within: 1e-3,
      },
      {
        name: "the faucets stand 5 1/2 in apart (Perlick EA2110)",
        read: {
          type: "distance",
          from: { site: "rightSpout" },
          to: { site: "leftSpout" },
          along: "x",
        },
        equals: 5.5 * INCH,
        within: 1e-3,
      },
      {
        name: "the lever stud tops 97.64 mm over the spout's tip (Micro Matic 4933)",
        read: {
          type: "distance",
          from: { site: "leftSpout" },
          to: { site: "leftTap" },
          along: "y",
        },
        equals: 97.64 * MM,
        within: 1e-3,
      },
    ],
  },
  "plumbing-tap-lever-quarter-turn": {
    create: () =>
      AutoMovieArchetypeTap.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 71, column: 7 },  ...PLUMBING_INPUTS.tap, height: 0.15, reach: 0.108, outlet: 0.07 }),
    promises: [
      {
        name: "the lever turns through the specified quarter turn",
        read: { type: "size", site: "lever", of: "travel" },
        equals: 90,
      },
      {
        name: "the body stands from the floor to the tap's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the spout reaches out its reach from the body's axis",
        read: {
          type: "distance", from: { at: {} },
          to: { parts: ["spout"], align: { z: "max" } }, along: "z",
        },
        equals: { read: { type: "dimension", id: "reach" } },
        within: 1e-9,
      },
      {
        name: "the exposed spout starts at the body wall",
        read: { type: "extent", along: "z", parts: ["spout"] },
        equals: 0.108 - 0.04 / 2,
        within: 1e-9,
      },
      {
        name: "the spout's underside lies at the outlet height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["spout"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "outlet" } },
        within: 1e-9,
      },
      {
        name: "the water leaves at the spout's lower lip",
        read: { type: "distance", from: { at: {} }, to: { site: "spout" }, along: "y" },
        equals: { read: { type: "dimension", id: "outlet" } },
        within: 1e-9,
      },
      {
        name: "the water leaves one spout radius inside the spout's tip",
        read: { type: "distance", from: { at: {} }, to: { site: "spout" }, along: "z" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["spout"], align: { z: "max" } },
            along: "z",
          },
          plus: {
            read: { type: "extent", along: "y", parts: ["spout"] },
            times: -0.5,
          },
        },
        within: 1e-9,
      },
    ],
  },
  "plumbing-tap-reach-past-grohe": {
    create: () => AutoMovieArchetypeTap.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 141, column: 19 },  ...PLUMBING_INPUTS.tap, reach: 0.2 }, 2),
    refused: "a projection of 106 to 109 mm",
  },
  "plumbing-bathtub-alcove": {
    create: () => AutoMovieArchetypeBathtub.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 137, column: 19 },  ...SANITARY_INPUTS.bathtub }, 3),
    promises: [
      {
        name: "the alcove bath is 60 in long",
        read: { type: "dimension", id: "length" },
        equals: 60 * INCH,
        within: 1e-9,
      },
      {
        name: "the bath's rim stands 14 in high",
        read: { type: "dimension", id: "rim" },
        equals: 14 * INCH,
        within: 1e-9,
      },
      {
        name: "the front rim ledge runs the whole length",
        read: { type: "size", site: "rim", of: "length" },
        equals: 60 * INCH,
        within: 1e-9,
      },
    ],
  },
  "plumbing-washbasin-mixer": {
    create: () => AutoMovieArchetypeWashbasin.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 160, column: 19 },  ...SANITARY_INPUTS.washbasin }, 6),
    promises: [
      {
        name: "the mixer turns 50 degrees to one side (GROHE Eurosmart)",
        read: { type: "size", site: "tap", of: "travel" },
        equals: 50,
      },
      {
        name: "and 50 degrees to the other (GROHE Eurosmart)",
        read: { type: "size", site: "tap", of: "reverse" },
        equals: 50,
      },
      {
        name: "the lever lifts 39 degrees (GROHE Eurosmart)",
        read: { type: "size", site: "lift", of: "travel" },
        equals: 39,
      },
    ],
  },
  "plumbing-toilet-lid-down": {
    create: () => AutoMovieArchetypeToilet.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 180, column: 19 },  ...SANITARY_INPUTS.toilet }, 6),
    state: { lid: 90 },
    promises: [
      {
        name: "lowered, the lid lies on the seat ring",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["lid"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "seat" } },
        within: 1e-3,
      },
      {
        name: "lowered, the lid reaches the toilet's far end",
        read: {
          type: "distance",
          from: { at: { z: 0 } },
          to: { parts: ["lid"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-3,
      },
    ],
  },
  "plumbing-shower-valve": {
    create: () => AutoMovieArchetypeShower.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 208, column: 19 },  ...SANITARY_INPUTS.shower }, 6),
    promises: [
      {
        name: "the valve turns the pressure-balance cartridge's 150 degrees",
        read: { type: "size", site: "control", of: "travel" },
        equals: 150,
      },
    ],
  },
  "plumbing-shower-valve-past-hot": {
    create: () => AutoMovieArchetypeShower.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 218, column: 19 },  ...SANITARY_INPUTS.shower }, 6),
    state: { control: 151 },
    refused: "Coordinate outside travel on control",
  },
  "plumbing-valve-4in": {
    create: () => AutoMovieArchetypeValve.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 231, column: 19 },  ...PLUMBING_INPUTS.valve, model: "4in" }, 2),
    promises: [
      {
        name: "the physical rim is 254 mm across",
        read: { type: "extent", along: "x", parts: ["rim"] },
        equals: 0.254,
        within: 1e-9,
      },
      {
        name: "the handwheel is 254 mm across",
        read: { type: "size", site: "wheel", of: "radius" },
        equals: 0.127,
      },
      {
        name: "the handwheel levels 610 mm over the pipe's axis",
        read: {
          type: "distance",
          from: { parts: ["pipe"] },
          to: { site: "wheel" },
          along: "y",
        },
        equals: 0.61,
        within: 1e-9,
      },
    ],
  },
  "plumbing-valve-6in": {
    create: () => AutoMovieArchetypeValve.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 258, column: 19 },  ...PLUMBING_INPUTS.valve, model: "6in" }, 2),
    promises: [
      {
        name: "the 6 in valve's bore comes from its row",
        read: { type: "dimension", id: "bore" },
        equals: 0.15,
      },
      {
        name: "the 6 in valve's height comes from its row",
        read: { type: "dimension", id: "height" },
        equals: 0.789,
      },
      {
        name: "the 6 in valve's wheel comes from its row",
        read: { type: "dimension", id: "wheel" },
        equals: 0.305,
      },
    ],
  },
  "plumbing-valve-mass-past-band": {
    create: () => AutoMovieArchetypeValve.create({ location: { file: "src/executable/cases/plumbingCases.ts", line: 278, column: 19 },  ...PLUMBING_INPUTS.valve, model: "4in", mass: 100 }),
    refused: "Value outside Installed support rating",
  },
};
