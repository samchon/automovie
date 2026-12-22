import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HARP_UNITS } from "./HARP_UNITS";

type Dimension = AutoMovieArchetypeHarp.Dimension;

/** The white keys from C3 to C6 by MIDI number, the longest string first. */
const PITCHES: readonly number[] = [
  48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79,
  81, 83, 84,
];

/** Authored shares along both beams between which the strings stand. */
const ROW = { from: 0.1, to: 0.9 } as const;

const WOOD: string = "#8a5a32";
const NYLON: string = "#e9e4d4";

/** A foot, a leaning sound box, a pillar, a neck and its row of strings. */
export function createHarpArchetype(
  params: AutoMovieArchetypeHarp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHarp.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const shoulderHeight = { dimension: "shoulderHeight" } as const;
  const neckRise = { dimension: "neckRise" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const boxWidth = { dimension: "boxWidth" } as const;
  const boxThickness = { dimension: "boxThickness" } as const;
  const neckWidth = { dimension: "neckWidth" } as const;
  const stringDiameter = { dimension: "stringDiameter" } as const;
  const neckEnd = sum<Dimension>(shoulderHeight, neckRise);
  const pin = (part: "soundBox" | "neck", index: number) => ({
    part,
    station: { at: ROW.from },
    spread: {
      index,
      count: PITCHES.length,
      to: { part, station: { at: ROW.to } },
    },
  });
  const neckSection = { width: neckWidth, depth: neckWidth } as const;
  return {
    type: "model",
    location,
    id: id ?? "harp",
    name: "harp",
    draw: {
      family: "harp",
      units: HARP_UNITS,
      seed,
      fixed,
      limits: authoredLimits(HARP_UNITS, {
        height: "The pillar stands in front of the strings.",
        depth: "The strings stand side by side.",
        shoulderHeight: "The box leans on a shoulder.",
        neckRise: "The shortest string has a length.",
        footHeight: "The harp stands on a foot.",
        boxWidth: "The box is hollow wood.",
        boxThickness: "The box is hollow wood.",
        pillarDiameter: "The pillar bears the strings' pull.",
        neckWidth: "The neck holds the pins.",
        stringDiameter: "A string is round.",
        mass: "The harp weighs something.",
      }),
      constraints: [
        {
          terms: { height: 1, shoulderHeight: -1, neckRise: -1 },
          minimum: 0,
          reason: "The neck does not climb toward the player.",
        },
        {
          terms: { shoulderHeight: 1, footHeight: -1 },
          minimum: 0,
          reason: "The box rises from its foot.",
        },
      ],
    },
    parts: [
      boxPart<Dimension>("foot", boxWidth, footHeight, depth, WOOD),
      {
        id: "soundBox",
        color: WOOD,
        // A hollow box of thin boards beside the solid neck and pillar.
        density: 0.25,
        shape: {
          type: "strut",
          section: { width: boxWidth, depth: boxThickness },
          from: { part: null, offset: { y: footHeight, z: depth } },
          to: { part: null, offset: { y: shoulderHeight } },
        },
      },
      rodPart<Dimension>(
        "pillar",
        scaled(0.5, { dimension: "pillarDiameter" }),
        { y: footHeight, z: depth },
        { y: height, z: depth },
        WOOD,
        false,
      ),
      {
        id: "neck",
        color: WOOD,
        shape: {
          type: "strut",
          section: neckSection,
          from: { part: null, offset: { y: height, z: depth } },
          to: { part: null, offset: { y: neckEnd } },
        },
      },
      {
        id: "neckBlock",
        color: WOOD,
        shape: {
          type: "strut",
          section: neckSection,
          from: { part: null, offset: { y: shoulderHeight } },
          to: { part: null, offset: { y: neckEnd } },
        },
      },
      ...PITCHES.map((pitch, index) => ({
        id: `string${pitch}`,
        color: NYLON,
        shape: {
          type: "strut" as const,
          radius: scaled<Dimension>(0.5, stringDiameter),
          from: pin("soundBox", index),
          to: pin("neck", index),
        },
      })),
    ],
    connections: [
      placeAt<Dimension>(
        "foot",
        { z: sum<Dimension>(depth, boxThickness) },
        { y: "min", z: "max" },
      ),
    ],
    sites: [
      ...PITCHES.map(
        (pitch) =>
          ({
            id: `string${pitch}`,
            kind: "bar",
            symmetry: "none",
            at: {
              part: `string${pitch}`,
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            grip: "precision",
            aperture: scaled<Dimension>(2, stringDiameter),
            length: { part: `string${pitch}` },
          }) as const,
      ),
      {
        id: "shoulder",
        kind: "surface",
        direction: "normal",
        at: {
          part: "soundBox",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: boxWidth,
        depth: boxThickness,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
