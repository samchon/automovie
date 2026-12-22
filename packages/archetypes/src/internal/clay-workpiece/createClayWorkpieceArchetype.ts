import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CLAY_WORKPIECE_BANDS } from "./CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_OPTIONS } from "./CLAY_WORKPIECE_OPTIONS";
import { CLAY_WORKPIECE_PROFILES } from "./CLAY_WORKPIECE_PROFILES";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const CLAY: string = "#9c6b4a";

/** Authored turn of the wall between its foot and its belly. */
const FOOT = [
  { of: 0.3, into: 0.5 },
  { of: 0.6, into: 0.84 },
] as const;

/** How far the lip is rounded on each side, as a share of the wall. */
const ROUND: number = 0.25;

/**
 * One lump of clay at one stage of throwing.
 *
 * Every stage has the same parts, rows and places, so that a motion can work
 * one stage into the next. A solid mound is the vessel whose hollow is a pin's
 * width.
 */
export function createClayWorkpieceArchetype(
  params: AutoMovieArchetypeClayWorkpiece.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const { belly, shoulder } = CLAY_WORKPIECE_PROFILES[kind];
  const base = { dimension: "baseDiameter" } as const;
  const rim = { dimension: "rimDiameter" } as const;
  const mouth = { dimension: "mouthDiameter" } as const;
  const height = { dimension: "height" } as const;
  const floor = { dimension: "floorThickness" } as const;
  const lip = shoulder[3].up;

  /** The height a share of the way from the floor's top to the rim. */
  const up = (share: number): Value =>
    sum(scaled(1 - share, floor), scaled(share, height));
  const radius = (from: Dimension, to: Dimension, into: number): Value =>
    sum(
      scaled(0.5 * (1 - into), { dimension: from }),
      scaled(0.5 * into, { dimension: to }),
    );

  const side = (
    name: "outerWallLeft" | "outerWallRight",
    sign: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id: name,
    kind: "surface",
    direction: "normal",
    symmetry: "none",
    at: {
      part: null,
      offset: {
        x: scaled(0.5 * sign, { dimension: "bellyDiameter" }),
        y: up(belly),
      },
      facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  });

  return {
    type: "model",
    location,
    id: id ?? "clayWorkpiece",
    name: "clay",
    draw: {
      family: "clayWorkpiece",
      units: CLAY_WORKPIECE_UNITS,
      seed,
      fixed,
      bands: CLAY_WORKPIECE_BANDS[kind],
      choices: { kind: { value: kind, options: CLAY_WORKPIECE_OPTIONS } },
      constraints: [
        {
          terms: { baseDiameter: 1, floorDiameter: -1 },
          minimum: 0,
          reason: "The clay stands round the floor of its hollow.",
        },
        {
          terms: { bellyDiameter: 1, hollowDiameter: -1 },
          minimum: 0,
          reason: "The clay stands round its hollow.",
        },
        {
          terms: { rimDiameter: 1, mouthDiameter: -1 },
          minimum: 0,
          reason: "The rim runs round the mouth.",
        },
        {
          terms: { bellyDiameter: 1, baseDiameter: -1 },
          minimum: 0,
          reason: "The clay leans out from its base to its belly.",
        },
        {
          terms: { bellyDiameter: 1, rimDiameter: -1 },
          minimum: 0,
          reason: "The clay is widest at its belly, not at its rim.",
        },
        {
          terms: { height: 1, floorThickness: -1 },
          minimum: 0,
          reason: "The wall rises from the floor to the rim.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.5, base) },
            { y: floor, outer: scaled(0.5, base) },
          ],
        },
        color: CLAY,
      },
      {
        id: "wall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            ...[{ of: 0, into: 0 }, ...FOOT, { of: 1, into: 1 }].map(
              ({ of, into }) => ({
                y: up(of * belly),
                outer: radius("baseDiameter", "bellyDiameter", into),
                inner: radius("floorDiameter", "hollowDiameter", into),
              }),
            ),
            ...shoulder.map((row) => ({
              y: up(row.up),
              outer: radius("bellyDiameter", "rimDiameter", row.into),
              inner: radius("hollowDiameter", "mouthDiameter", row.into),
            })),
            {
              y: height,
              outer: radius("rimDiameter", "mouthDiameter", ROUND),
              inner: radius("rimDiameter", "mouthDiameter", 1 - ROUND),
            },
          ],
        },
        color: CLAY,
      },
    ],
    sites: [
      {
        id: "baseMount",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: {
          part: "floor",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: base,
        depth: base,
      },
      side("outerWallLeft", 1),
      side("outerWallRight", -1),
      {
        id: "innerFloor",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "floor", align: { y: "max" } },
        width: { dimension: "floorDiameter" },
        depth: { dimension: "floorDiameter" },
      },
      {
        id: "innerRim",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(0.5, mouth), y: up(lip) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "rimTop",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(0.25, sum(rim, mouth)), y: height },
        },
        width: scaled(0.5 - ROUND, difference(rim, mouth)),
      },
    ],
    stands: true,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
