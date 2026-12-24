import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * Stairs, ramps and ladders. Each rises where its dimensions say it does, and a
 * ladder leans as 29 CFR 1926.1053(b)(5)(i) asks.
 */
export const buildingAccessCases: Readonly<Record<string, IArchetypeCase>> = {
  "stairs-flight": {
    create: () =>
      AutoMovieArchetypeStairs.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 14, column: 7 },
          ...BUILDING_INPUTS.stairs,
          steps: 4,
        },
        1,
      ),
    promises: [
      {
        name: "each nosing is one riser up from the last",
        read: {
          type: "distance",
          from: { site: "step1" },
          to: { site: "step4" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "riser" }, times: 3 },
        within: 1e-9,
      },
      {
        name: "each nosing is one tread on from the last",
        read: {
          type: "distance",
          from: { site: "step1" },
          to: { site: "step4" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "tread" }, times: 3 },
        within: 1e-9,
      },
    ],
  },
  "stairs-stated-flight": {
    create: () =>
      AutoMovieArchetypeStairs.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 47, column: 7 },
        steps: 4,
        occupancy: "over50",
        riser: 0.15,
        tread: 0.3,
        railHeight: 0.9,
        railDiameter: 0.04,
        mass: 40,
        rail: "both",
      }),
    promises: [
      {
        name: "four risers of 40 kg weigh 160 kg",
        read: { type: "mass" },
        equals: 160,
        within: 1e-9,
      },
      {
        name: "the rail runs 12 in level past the top nosing",
        read: {
          type: "distance",
          from: { site: "step4" },
          to: { parts: ["post-high-left"] },
          along: "z",
        },
        equals: 0.305,
        within: 1e-9,
      },
    ],
  },
  "stairs-with-a-deep-landing": {
    create: () =>
      AutoMovieArchetypeStairs.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 47, column: 7 },
        steps: 7,
        occupancy: "under50",
        riser: 0.17,
        tread: 0.29,
        railHeight: 0.9,
        railDiameter: 0.04,
        landing: 2,
        mass: 40,
        rail: "right",
        build: { extension: 0.5 },
      }),
    promises: [
      {
        name: "the landing is as deep as its author says",
        read: { type: "extent", parts: ["landing"], along: "z" },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the landing rises from the floor by all seven risers",
        read: { type: "extent", parts: ["landing"], along: "y" },
        equals: 7 * 0.17,
        within: 1e-9,
      },
      {
        name: "the landing begins at the last nosing",
        read: {
          type: "distance",
          from: { site: "step7" },
          to: { parts: ["landing"], align: { y: "max", z: "min" } },
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rail runs on level as far as its author says",
        read: {
          type: "distance",
          from: { site: "step7" },
          to: { parts: ["post-high-right"] },
          along: "z",
        },
        equals: 0.5,
        within: 1e-9,
      },
    ],
  },
  // A flight has a step below its landing, and as many above it as its author
  // states. ADA 405.2's slope of 1 in 12 binds no ramp whose author states another.
  "stairs-of-one-riser": {
    create: () =>
      AutoMovieArchetypeStairs.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 78, column: 7 },
          ...BUILDING_INPUTS.stairs,
          steps: 1,
        },
        1,
      ),
    faults: "A flight has a step below its landing.",
  },
  "stairs-of-21-risers": {
    create: () =>
      AutoMovieArchetypeStairs.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 90, column: 7 },
          ...BUILDING_INPUTS.stairs,
          steps: 21,
        },
        1,
      ),
    promises: [
      {
        name: "the landing stands 21 risers high",
        read: { type: "extent", parts: ["landing"], along: "y" },
        equals: { read: { type: "dimension", id: "riser" }, times: 21 },
        within: 1e-9,
      },
    ],
  },
  "ladder-of-31-rungs": {
    create: () =>
      AutoMovieArchetypeLadder.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 102, column: 7 },
          ...BUILDING_INPUTS.ladder,
          rungs: 31,
        },
        1,
      ),
    promises: [
      {
        name: "31 rungs stand a spacing apart",
        read: { type: "distance", from: { site: "rung1" }, to: { site: "rung31" } },
        equals: { read: { type: "dimension", id: "spacing" }, times: 30 },
        within: 1e-9,
      },
    ],
  },
  "ladder-of-half-a-rung": {
    create: () =>
      AutoMovieArchetypeLadder.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 118, column: 7 },
          ...BUILDING_INPUTS.ladder,
          rungs: 2.5,
        },
        1,
      ),
    faults: "A ladder has rungs.",
  },
  "ramp-steeper-than-1-in-12": {
    create: () =>
      AutoMovieArchetypeRamp.create(
        {
          location: { file: "src/executable/cases/buildingAccessCases.ts", line: 114, column: 7 },
          ...BUILDING_INPUTS.ramp,
          slope: 1 / 10,
        },
        1,
      ),
    promises: [
      {
        name: "the incline's face is square to the slope of 1 in 10",
        read: {
          type: "angle",
          from: { site: "slope", axis: "y" },
          to: "y",
        },
        equals: (Math.atan(1 / 10) * 180) / Math.PI,
        within: 1e-9,
      },
    ],
  },
  "ramp-slope": {
    create: () =>
      AutoMovieArchetypeRamp.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 126, column: 7 },
        slope: 1 / 12,
        rise: 0.6,
        width: 1,
        railHeight: 0.9,
        railDiameter: 0.04,
        mass: 300,
      }),
    promises: [
      {
        name: "the incline's face is square to the slope of 1 in 12",
        read: {
          type: "angle",
          from: { site: "slope", axis: "y" },
          to: "y",
        },
        equals: (Math.atan(1 / 12) * 180) / Math.PI,
        within: 1e-6,
      },
      {
        name: "the top meets the floor level of the rise",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "rise" } },
        within: 1e-9,
      },
      {
        name: "the landing stands on the floor, as tall as the rise",
        read: { type: "extent", parts: ["landing"], along: "y" },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "no corner of the incline goes under the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["incline"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the incline runs from the floor line to the top's edge",
        read: { type: "extent", parts: ["incline"], along: "z" },
        equals: { read: { type: "dimension", id: "run" } },
      },
      {
        name: "the incline climbs the whole rise",
        read: { type: "extent", parts: ["incline"], along: "y" },
        equals: { read: { type: "dimension", id: "rise" } },
      },
      {
        name: "the slope contact lies on the incline's face",
        read: {
          type: "crossings",
          from: { site: "slope", offset: { y: 0.001 } },
          to: { site: "slope", offset: { y: -0.001 } },
          parts: ["incline"],
        },
        least: 1,
      },
    ],
  },
  "ramp-with-one-rail": {
    create: () =>
      AutoMovieArchetypeRamp.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 126, column: 7 },
        slope: 1 / 20,
        rise: 0.2,
        width: 1.4,
        rail: "left",
        railHeight: 0.95,
        railDiameter: 0.035,
        mass: 300,
        build: { landing: 2.5, extension: 0.4, posts: 1 },
      }),
    promises: [
      {
        name: "the landing is as deep as its author says",
        read: { type: "extent", parts: ["landing"], along: "z" },
        equals: 2.5,
        within: 1e-9,
      },
      {
        name: "the hand line climbs the rise",
        read: {
          type: "distance",
          from: { site: "leftHandrail", u: 0 },
          to: { site: "leftHandrail", u: 1 },
          along: "y",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the rail starts level before the foot",
        read: { type: "extent", parts: ["rail-foot-left"], along: "z" },
        equals: 0.4,
        within: 1e-9,
      },
      {
        // Four metres of run and a little more of slope take five steps.
        name: "a post stands at least every metre, the last at the crest",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["post-left-5"] },
          along: "z",
        },
        equals: 4,
        within: 1e-9,
      },
      {
        name: "every post stands on the floor",
        each: "post-left-",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "ladder-leaning": {
    create: () =>
      AutoMovieArchetypeLadder.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 175, column: 7 },
        kind: "leaning",
        rungs: 8,
        spacing: 0.3,
        width: 0.35,
        rungDiameter: 0.03,
        mass: 1,
      }),
    promises: [
      {
        name: "eight rungs of 1 kg weigh 8 kg",
        read: { type: "mass" },
        equals: 8,
        within: 1e-9,
      },
      {
        name: "a rung's contact faces out of the ladder's plane",
        read: {
          type: "angle",
          from: { site: "rung3", axis: "y" },
          to: { from: { at: {} }, to: { site: "rung3" } },
        },
        equals: 90,
        within: 1e-9,
      },
      {
        name: "a rail runs nine spacings, one more than the rungs",
        read: { type: "size", site: "leftRail", of: "length" },
        equals: 9 * 0.3,
      },
      {
        name: "the first rung is one spacing above the foot",
        read: { type: "distance", from: { at: {} }, to: { site: "rung1" } },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "the rungs are one spacing apart",
        read: {
          type: "distance",
          from: { site: "rung4" },
          to: { site: "rung5" },
        },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "a rung spans the clear width between the rails",
        read: { type: "size", site: "rung3", of: "length" },
        equals: 0.35,
      },
      {
        name: "the rails stand a width and a rung diameter apart",
        read: {
          type: "distance",
          from: { site: "rightRail" },
          to: { site: "leftRail" },
          along: "x",
        },
        equals: 0.35 + 0.03,
        within: 1e-9,
      },
      {
        name: "the foot stands a quarter of the working length out",
        read: {
          type: "angle",
          from: { site: "leftRail", axis: "x" },
          to: "y",
        },
        equals: (Math.asin(1 / 4) * 180) / Math.PI,
        within: 1e-6,
      },
    ],
  },
  "ladder-fixed": {
    create: () =>
      AutoMovieArchetypeLadder.create({
        location: { file: "src/executable/cases/buildingAccessCases.ts", line: 245, column: 7 },
        kind: "fixed",
        rungs: 4,
        spacing: 0.3,
        width: 0.45,
        rungDiameter: 0.03,
        mass: 2,
      }),
    promises: [
      {
        name: "the top rung is four spacings up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rung4" },
          along: "y",
        },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "the rungs stand plumb above each other",
        read: {
          type: "distance",
          from: { site: "rung1" },
          to: { site: "rung4" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
};
