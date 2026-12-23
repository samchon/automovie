import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** One pound, kilograms. */
const POUND: number = 0.45359237;

/** The boards, skis, skates and sleds that glide on snow, ice or tarmac. */
export const glidingCases: Readonly<Record<string, IArchetypeCase>> = {
  "gliding-ice-skate": {
    create: () => AutoMovieArchetypeIceSkate.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 19, column: 19 },  ...SPORT_INPUTS.iceSkate, }, 1),
    promises: [
      {
        name: "the runner is the size guide's 0.263 m long",
        read: { type: "extent", parts: ["runner"], along: "z" },
        equals: 0.263,
        within: 1e-12,
      },
      {
        name: "the boot is the size guide's 0.252 m long",
        read: { type: "extent", parts: ["boot"], along: "z" },
        equals: 0.252,
        within: 1e-12,
      },
      {
        name: "the runner stands on the ice",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["runner"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "gliding-runner-sled-54": {
    create: () => AutoMovieArchetypeRunnerSled.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 47, column: 19 },  ...SPORT_INPUTS.runnerSled,  model: "flexibleFlyer54" }, 1),
    promises: [
      {
        name: "the sled is 54 in long, deck to steering bar",
        read: { type: "extent", parts: ["deck", "steeringBar"], along: "z" },
        equals: 54 * INCH,
        within: 1e-9,
      },
      {
        name: "the sled weighs its 13 lb shipping weight",
        read: { type: "mass" },
        equals: 13 * POUND,
        within: 1e-9,
      },
      {
        name: "the deck's top is 6.5 in above the snow",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["deck"], align: { y: "max" } },
          along: "y",
        },
        equals: 6.5 * INCH,
        within: 1e-9,
      },
    ],
  },
  "gliding-skateboard": {
    create: () => AutoMovieArchetypeSkateboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 75, column: 19 },  ...SPORT_INPUTS.skateboard,  model: "8.5x33.5" }, 1),
    promises: [
      {
        name: "a wheel stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-front-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the axles are the read 15 in wheelbase apart",
        read: {
          type: "distance",
          from: { parts: ["wheel-front-left"] },
          to: { parts: ["wheel-back-left"] },
          along: "z",
        },
        equals: 15 * INCH,
        within: 1e-9,
      },
    ],
  },
  "gliding-ski-163": {
    create: () => AutoMovieArchetypeSki.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 102, column: 19 },  size: "163cm" }, 1),
    promises: [
      {
        name: "the ski is its listed 1.63 m long",
        read: { type: "extent", along: "z" },
        equals: 1.63,
        within: 1e-12,
      },
      {
        name: "the base lies on the snow",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the boot's stance is the maker's 20 mm behind centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "stance" },
          along: "z",
        },
        equals: 0.02,
        within: 1e-12,
      },
    ],
  },
  "gliding-surfboard": {
    create: () => AutoMovieArchetypeSurfboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 135, column: 19 },  ...SPORT_INPUTS.surfboard }, 1),
    promises: [
      {
        name: "the board lies flat on the ground",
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
        name: "the board spans its length",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the rail handle's aperture is the board's thickness",
        read: { type: "size", site: "rail", of: "aperture" },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-9,
      },
      ...([
        ["frontStance", "z", -SPORT_INPUTS.surfboard.frontFoot],
        ["rearStance", "z", SPORT_INPUTS.surfboard.rearFoot],
        ["leftPalm", "z", -SPORT_INPUTS.surfboard.palmAhead],
        ["rightPalm", "z", -SPORT_INPUTS.surfboard.palmAhead],
        ["leftPalm", "x", -SPORT_INPUTS.surfboard.palmSpacing / 2],
        ["rightPalm", "x", SPORT_INPUTS.surfboard.palmSpacing / 2],
        ["prone", "z", SPORT_INPUTS.surfboard.proneBehind],
      ] as const).map(([site, along, equals]) => ({
        name: `${site} stands where the author puts it along ${along}`,
        read: { type: "distance", from: { at: {} }, to: { site }, along } as const,
        equals,
        within: 1e-9,
      })),
      ...([
        ["leftRail", -0.5],
        ["rightRail", 0.5],
      ] as const).map(([site, times]) => ({
        name: `${site} lies on the side of its palm`,
        read: { type: "distance", from: { at: {} }, to: { site }, along: "x" } as const,
        equals: { read: { type: "dimension", id: "width" } as const, times },
        within: 1e-9,
      })),
    ],
  },
  "gliding-surfboard-without-a-rider": {
    create: () => AutoMovieArchetypeSurfboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 188, column: 19 }, model: "6'0", mass: 3 }),
    promises: [
      {
        name: "the deck is the board's whole top",
        read: { type: "size", site: "deck", of: "depth" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
  "gliding-surfboard-one-palm-distance": {
    create: () => AutoMovieArchetypeSurfboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 200, column: 19 }, model: "6'0", mass: 3, palmAhead: 0.3 }),
    refused: true,
  },
  "gliding-surfboard-foot-past-the-nose": {
    create: () => AutoMovieArchetypeSurfboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 204, column: 19 }, model: "6'0", mass: 3, frontFoot: 0.8 }),
    refused: "The front foot's patch lies on the deck.",
  },
  "gliding-snowboard": {
    create: () => AutoMovieArchetypeSnowboard.create({ location: { file: "src/executable/cases/glidingCases.ts", line: 163, column: 19 },  ...SPORT_INPUTS.snowboard, }, 1),
    promises: [
      {
        name: "the board is the read 1.54 m long, tip to tail",
        read: { type: "extent", along: "z" },
        equals: 1.54,
        within: 1e-12,
      },
      {
        name: "the base rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
};
