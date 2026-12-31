import { HAMMER_THROW_REFERENCE } from "../../internal/sport-implements/HAMMER_THROW_REFERENCE";
import { JAVELIN_REFERENCE } from "../../internal/sport-implements/JAVELIN_REFERENCE";
import { SHOT_REFERENCE } from "../../internal/sport-implements/SHOT_REFERENCE";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeShot } from "../../templates/sport/equipment/AutoMovieArchetypeShot";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

/** A women's discus with a smaller flat, a denser rim and a shorter hold. */
const discus = (changes: Partial<AutoMovieArchetypeDiscus.IParams> = {}) =>
  AutoMovieArchetypeDiscus.create({
    kind: "women",
    diameter: 0.181,
    thickness: 0.038,
    flat: 0.052,
    rim: 0.0125,
    mass: 1.2,
    hook: 0.07,
    rimDensity: 4,
    ...changes,
  });

/** A men's hammer a little short, with a deeper and wider handle. */
const hammer = (changes: Partial<AutoMovieArchetypeHammerThrow.IParams> = {}) =>
  AutoMovieArchetypeHammerThrow.create({
    kind: "men",
    length: 1.2,
    diameter: 0.12,
    mass: 7.3,
    handleDiameter: 0.014,
    handleWidth: 0.13,
    handleDepth: 0.12,
    braceDiameter: 0.01,
    wireDiameter: 0.004,
    ...changes,
  });

/** A women's javelin with a slimmer nose and a stouter tail. */
const javelin = (changes: Partial<AutoMovieArchetypeJavelin.IParams> = {}) =>
  AutoMovieArchetypeJavelin.create({
    kind: "women",
    length: 2.25,
    diameter: 0.022,
    balance: 0.85,
    mass: 0.62,
    cordThickness: 0.002,
    cordWidth: 0.14,
    headLength: 0.26,
    tip: 0.002,
    nose: 0.6,
    headEnd: 0.75,
    front: 0.88,
    rear: 0.95,
    tail: 0.6,
    end: 0.005,
    ...changes,
  });

/** The implements an athlete throws: the discus, hammer, javelin and shot. */
export const throwingCases: Readonly<Record<string, IArchetypeCase>> = {
  "throwing-discus-men": {
    create: () => AutoMovieArchetypeDiscus.create({ kind: "men" }, 3),
    promises: [
      {
        name: "the men's discus weighs the admission 2 kg",
        read: { type: "mass" },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the disc is as thick as drawn at its middle",
        read: { type: "extent", parts: ["disc"], along: "y" },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-12,
      },
      {
        name: "the rim is thinner than the middle by the rule's figures",
        read: { type: "extent", parts: ["rim"], along: "y" },
        least: 0.0119,
        most: 0.0131,
      },
    ],
  },
  "throwing-discus-heavy-rim": {
    create: () => discus(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("disc", "y", "max", 0.038),
      partReaches("rim", "x", "max", 0.0905, 1e-4),
      partReaches("rim", "y", "center", 0.019),
      ...placedAt("edge", { x: 0, y: 0.02525, z: 0.08425 }),
      ...placedAt("grip", { x: 0, y: 0.019, z: 0 }),
      {
        name: "the fingertips take the stated length of the rim",
        read: { type: "size", site: "edge", of: "length" },
        equals: 0.07,
        within: 1e-12,
      },
    ],
  },
  "throwing-discus-lighter-than-the-rule": {
    create: () => discus({ mass: 0.9 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "throwing-hammer-men": {
    create: () => AutoMovieArchetypeHammerThrow.create({ ...SPORT_INPUTS.hammerThrow, kind: "men" }, 3),
    promises: [
      {
        name: "the rule's 1.215 m runs from the handle's inside to the head's far end",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "min" } },
          to: { parts: ["handle"], align: { y: "min" } },
          along: "y",
        },
        equals: HAMMER_THROW_REFERENCE.men.length,
        within: 1e-12,
      },
      {
        name: "the wire touches the head's top",
        read: { type: "gap", from: ["wire"], to: ["head"] },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "both braces take hold of the wire's end",
        read: { type: "gap", from: ["wire"], to: ["brace-left", "brace-right"] },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "a brace holds the grip's end",
        read: { type: "gap", from: ["brace-left"], to: ["handle"] },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "throwing-hammer-deep-handle": {
    create: () => hammer(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("handle", "y", "min", 1.2),
      partReaches("handle", "x", "max", 0.065),
      partReaches("handle", "x", "min", -0.065),
      partReaches("wire", "y", "min", 0.12),
      partReaches("wire", "y", "max", 1.08),
      ...placedAt("head", { x: 0, y: 0.06, z: 0 }),
      ...placedAt("grip", { x: 0, y: 1.207, z: 0 }),
    ],
  },
  "throwing-hammer-outside-the-rule": {
    create: () => hammer({ length: 1.22, mass: 7.25, wireDiameter: 0.0025 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("handle", "y", "min", 1.22),
      partReaches("wire", "x", "max", 0.00125, 1e-4),
    ],
  },
  ...faultyCases(hammer, {
    "throwing-hammer-handle-on-the-head": [
      { handleDepth: 1.1 },
      "into head",
    ],
  }),
  "throwing-hammer-women": {
    create: () => AutoMovieArchetypeHammerThrow.create({ ...SPORT_INPUTS.hammerThrow, kind: "women" }, 3),
    promises: [
      {
        name: "the rule's 1.195 m runs from the handle's inside to the head's far end",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "min" } },
          to: { parts: ["handle"], align: { y: "min" } },
          along: "y",
        },
        equals: HAMMER_THROW_REFERENCE.women.length,
        within: 1e-12,
      },
    ],
  },
  "throwing-javelin-men": {
    create: () => AutoMovieArchetypeJavelin.create({ ...SPORT_INPUTS.javelin, kind: "men" }, 2),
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
        equals: JAVELIN_REFERENCE.men.mass,
        within: 1e-9,
      },
    ],
  },
  "throwing-javelin-women": {
    create: () => AutoMovieArchetypeJavelin.create({ ...SPORT_INPUTS.javelin, kind: "women" }, 2),
    promises: [
      {
        name: "the women's javelin weighs the admission 0.6 kg",
        read: { type: "mass" },
        equals: JAVELIN_REFERENCE.women.mass,
        within: 1e-9,
      },
    ],
  },
  "throwing-javelin-slim-nose": {
    create: () => javelin(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the javelin balances at the stated distance from its point",
        read: {
          type: "distance",
          from: { at: {} },
          to: { centreOfMass: true },
          along: "y",
        },
        equals: 0.85,
        within: 1e-9,
      },
      partReaches("head", "y", "max", 0.26),
      partReaches("shaft", "y", "max", 0.85),
      partReaches("tail", "y", "max", 2.25),
      partReaches("cord", "y", "min", 0.78),
      partReaches("cord", "y", "max", 0.92),
      partReaches("head", "x", "max", 0.00825),
      partReaches("tail", "x", "max", 0.011),
      ...placedAt("grip", { x: 0, y: 0.85, z: 0 }),
    ],
  },
  "throwing-javelin-outside-the-rule": {
    create: () => javelin({ mass: 0.59, rear: 0.85 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  ...faultyCases(javelin, {
    "throwing-javelin-thicker-behind-its-grip": [
      { rear: 1.05 },
      "Value outside The shaft is thickest at its grip.",
    ],
    "throwing-javelin-head-thicker-at-its-nose": [
      { headEnd: 0.55 },
      "The head tapers to its tip.",
    ],
    "throwing-javelin-shaft-thinner-than-its-head": [
      { front: 0.7 },
      "The shaft tapers from the grip to the head.",
    ],
    "throwing-javelin-tail-thicker-than-its-rear": [
      { tail: 0.97 },
      "The shaft tapers from the grip to the tail.",
    ],
  }),
  "throwing-shot-heavy": {
    create: () =>
      AutoMovieArchetypeShot.part({
        kind: "women",
        diameter: 0.1,
        massKg: 4.1,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("grip", { x: 0, y: 0.05, z: 0 }),
    ],
  },
  "throwing-shot-lighter-than-the-rule": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeShot.part({
        kind: "men",
        massKg: 7,
      }), { seed: 5 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  // Without a category each is its author's, and only the shape that all share is given.
  "throwing-shot-of-its-author": {
    create: () => AutoMovieArchetypeShot.part({ diameter: 0.09, massKg: 3 }),
    promises: [RESTING_PROMISE, MASS_PROMISE, ...placedAt("grip", { y: 0.045 })],
  },
  "throwing-discus-of-its-author": {
    create: () => AutoMovieArchetypeDiscus.create({ diameter: 0.17, thickness: 0.035, flat: 0.05, rim: 0.012, mass: 0.75 }),
    promises: [MASS_PROMISE],
  },
  "throwing-hammer-of-its-author": {
    create: () => AutoMovieArchetypeHammerThrow.create({ ...SPORT_INPUTS.hammerThrow, diameter: 0.09, length: 1.1, mass: 3 }),
    promises: [MASS_PROMISE],
  },
  "throwing-javelin-of-its-author": {
    create: () =>
      AutoMovieArchetypeJavelin.create({ ...SPORT_INPUTS.javelin, length: 1.9, diameter: 0.02, balance: 0.75, mass: 0.4, cordWidth: 0.13 }),
    promises: [MASS_PROMISE],
  },
  "throwing-shot-men": {
    create: () => asPartCase("case", AutoMovieArchetypeShot.part({ kind: "men" }), { seed: 5 }),
    promises: [
      {
        name: "the men's shot weighs the admission 7.26 kg",
        read: { type: "mass" },
        equals: SHOT_REFERENCE.men.mass,
        within: 1e-9,
      },
    ],
  },
  "throwing-shot-women": {
    create: () => asPartCase("case", AutoMovieArchetypeShot.part({ kind: "women" }), { seed: 5 }),
    promises: [
      {
        name: "the women's shot weighs the admission 4 kg",
        read: { type: "mass" },
        equals: 4,
        within: 1e-9,
      },
    ],
  },
  "throwing-discus-zero-diameter-faulty": {
    create: () => discus({ diameter: 0 }),
    faults: true,
  },
  "throwing-shot-zero-diameter-faulty": {
    create: () => AutoMovieArchetypeShot.part({ diameter: 0, massKg: 3 }),
    faults: true,
  },
};
