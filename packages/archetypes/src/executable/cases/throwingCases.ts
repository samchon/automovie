import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The implements an athlete throws: the discus, hammer, javelin and shot. */
export const throwingCases: Readonly<Record<string, IArchetypeCase>> = {
  "throwing-discus-men": {
    create: () => AutoMovieArchetypeDiscus.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 11, column: 19 },  kind: "men" }, 3),
    promises: [
      {
        name: "the men's discus weighs the admission 2 kg",
        read: { type: "mass" },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the rim ledge is on the disc's top edge",
        read: {
          type: "distance",
          from: { site: "rim" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the rim ledge is on the disc's edge toward +Z",
        read: {
          type: "distance",
          from: { site: "rim" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "throwing-hammer-men": {
    create: () => AutoMovieArchetypeHammerThrow.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 44, column: 19 },  ...SPORT_INPUTS.hammerThrow, kind: "men" }, 3),
    promises: [
      {
        name: "the rule's 1.215 m runs from the handle's inside to the head's far end",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "min" } },
          to: { parts: ["handle"], align: { y: "min" } },
          along: "y",
        },
        equals: 1.215,
        within: 1e-12,
      },
      {
        name: "the wire touches the head's top",
        read: { type: "gap", from: ["wire"], to: ["head"] },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the wire touches the handle's inside",
        read: { type: "gap", from: ["wire"], to: ["handle"] },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "throwing-hammer-women": {
    create: () => AutoMovieArchetypeHammerThrow.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 66, column: 19 },  ...SPORT_INPUTS.hammerThrow, kind: "women" }, 3),
    promises: [
      {
        name: "the rule's 1.195 m runs from the handle's inside to the head's far end",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "min" } },
          to: { parts: ["handle"], align: { y: "min" } },
          along: "y",
        },
        equals: 1.195,
        within: 1e-12,
      },
    ],
  },
  "throwing-javelin-men": {
    create: () => AutoMovieArchetypeJavelin.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 82, column: 19 },  ...SPORT_INPUTS.javelin, kind: "men" }, 2),
    promises: [
      {
        name: "the javelin balances on the cord's middle, where the hand grips",
        read: {
          type: "distance",
          from: { centreOfMass: true },
          to: { site: "grip" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the men's javelin weighs the admission 0.8 kg",
        read: { type: "mass" },
        equals: 0.8,
        within: 1e-9,
      },
    ],
  },
  "throwing-javelin-women": {
    create: () => AutoMovieArchetypeJavelin.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 104, column: 19 },  ...SPORT_INPUTS.javelin, kind: "women" }, 2),
    promises: [
      {
        name: "the women's javelin weighs the admission 0.6 kg",
        read: { type: "mass" },
        equals: 0.6,
        within: 1e-9,
      },
    ],
  },
  "throwing-shot-men": {
    create: () => AutoMovieArchetypeShot.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 115, column: 19 },  kind: "men" }, 5),
    promises: [
      {
        name: "the men's shot weighs the admission 7.26 kg",
        read: { type: "mass" },
        equals: 7.26,
        within: 1e-9,
      },
    ],
  },
  "throwing-shot-women": {
    create: () => AutoMovieArchetypeShot.create({ location: { file: "src/executable/cases/throwingCases.ts", line: 126, column: 19 },  kind: "women" }, 5),
    promises: [
      {
        name: "the women's shot weighs the admission 4 kg",
        read: { type: "mass" },
        equals: 4,
        within: 1e-9,
      },
    ],
  },
};
