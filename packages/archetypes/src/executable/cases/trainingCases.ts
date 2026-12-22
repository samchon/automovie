import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The avoirdupois ounce, kilograms. */
const OUNCE: number = 0.028349523125;

function boxingGloveOf(
  weight: AutoMovieArchetypeBoxingGlove.Weight,
  ounces: number,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeBoxingGlove.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 18, column: 19 },  ...GYM_INPUTS.boxing, weight }, 1),
    promises: [
      {
        name: "the glove weighs its named ounces",
        read: { type: "mass" },
        equals: ounces * OUNCE,
        within: 1e-9,
      },
    ],
  };
}

/** The boxes, boxing gloves and ball gloves a session trains with. */
export const trainingCases: Readonly<Record<string, IArchetypeCase>> = {
  "plyo-box": {
    create: () =>
      AutoMovieArchetypePlyoBox.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 34, column: 7 },  ...GYM_INPUTS.plyo }, 1),
    promises: [
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the jumping surface is the set height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "surface" },
          along: "y",
        },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "the box is centred across the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box"], align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the surface is as wide as the box",
        read: { type: "size", site: "surface", of: "width" },
        equals: 0.7,
        within: 1e-9,
      },
      {
        name: "the surface is as deep as the box",
        read: { type: "size", site: "surface", of: "depth" },
        equals: 0.55,
        within: 1e-9,
      },
    ],
  },
  "plyo-box-side-over-30-in": {
    create: () => AutoMovieArchetypePlyoBox.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 84, column: 19 },  ...GYM_INPUTS.plyo, height: 0.9 }, 1),
    refused: "inch training box design envelope.",
  },
  "boxing-glove-8-oz": boxingGloveOf("8oz", 8),
  "boxing-glove-10-oz": boxingGloveOf("10oz", 10),
  "boxing-glove-12-oz": boxingGloveOf("12oz", 12),
  "boxing-glove-on-its-palm": {
    create: () =>
      AutoMovieArchetypeBoxingGlove.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 92, column: 7 },  ...GYM_INPUTS.boxing, height: 0.15, cuff: 0.09 }, 2),
    promises: [
      {
        name: "the glove lies on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["fist"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the fist is the IBA's 20 cm long, forward of the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["fist"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the cuff runs back from the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cuff"], align: { z: "min" } },
          along: "z",
        },
        equals: -0.09,
        within: 1e-9,
      },
      {
        name: "the cuff is narrower than the fist",
        read: { type: "extent", parts: ["cuff"], along: "x" },
        most: 0.129,
        within: 1e-9,
      },
      {
        name: "the face that strikes is at the fist's front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the face points forward",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the hand goes in from behind, at the fist's middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "wear" },
          along: "z",
        },
        equals: 0.1,
        within: 1e-9,
      },
    ],
  },
  "fielder-glove": {
    create: () => AutoMovieArchetypeGlove.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 169, column: 19 },  mass: 0.6, thickness: 0.07, kind: "fielder" }, 21),
    promises: [
      {
        name: "the fielder's glove is the 13 in the rules allow from tip to heel",
        read: { type: "extent", along: "z" },
        equals: 13 * INCH,
        within: 1e-9,
      },
      {
        name: "the fielder's glove is the 7 3/4 in wide the rules allow",
        read: { type: "extent", along: "x" },
        equals: 7.75 * INCH,
        within: 1e-9,
      },
      {
        name: "the glove lies flat on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["glove"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the hand goes in at the glove's heel, behind its middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hand" },
          along: "z",
        },
        equals: -6.5 * INCH,
        within: 1e-9,
      },
      {
        name: "the pocket lies on top of the glove",
        read: {
          type: "distance",
          from: { parts: ["glove"], align: { y: "max" } },
          to: { site: "pocket" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "catcher-mitt": {
    create: () => AutoMovieArchetypeGlove.create({ location: { file: "src/executable/cases/trainingCases.ts", line: 219, column: 19 },  mass: 0.8, thickness: 0.09, width: 0.18, kind: "catcher" }, 21),
    promises: [
      {
        name: "the mitt is the 15 1/2 in the rules allow from top to bottom",
        read: { type: "extent", along: "z" },
        equals: 15.5 * INCH,
        within: 1e-9,
      },
    ],
  },
};
