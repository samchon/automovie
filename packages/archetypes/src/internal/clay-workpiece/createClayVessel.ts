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
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const CLAY: string = "#9c6b4a";

/** Shares of the wall's height at which it is widest and where its lip starts. */
const BELLY: number = 0.42;
const LIP: number = 0.95;

/** How far the lip is rounded on each side, as a share of the wall. */
const ROUND: number = 0.25;

/** A thrown vessel: a solid floor, a bellied wall and a rounded lip. */
export function createClayVessel(
  params: AutoMovieArchetypeClayWorkpiece.IVesselParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const base = { dimension: "baseDiameter" } as const;
  const belly = { dimension: "bellyDiameter" } as const;
  const rim = { dimension: "rimDiameter" } as const;
  const height = { dimension: "height" } as const;
  const wall = { dimension: "wallThickness" } as const;
  const floor = { dimension: "floorThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const bellyRadius = scaled(0.5, belly);
  const rimRadius = scaled(0.5, rim);

  /** The height a share of the way from the floor's top to the lip. */
  const up = (share: number): Value =>
    sum(scaled(1 - share, floor), scaled(share, height));
  const between = (from: Value, to: Value, share: number): Value =>
    sum(scaled(0.5 * (1 - share), from), scaled(0.5 * share, to));
  const ring = (y: Value, outer: Value) => ({
    y,
    outer,
    inner: difference(outer, wall),
  });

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
      offset: { x: scaled(sign, bellyRadius), y: up(BELLY) },
      facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  });

  return {
    type: "model",
    location,
    id: id ?? "clayWorkpiece",
    name: "clay vessel",
    draw: {
      family: "clayWorkpiece",
      units: CLAY_WORKPIECE_UNITS,
      seed,
      fixed,
      bands: CLAY_WORKPIECE_BANDS.vessel,
      choices: {
        kind: { value: "vessel", options: CLAY_WORKPIECE_OPTIONS },
      },
      constraints: [
        {
          terms: { baseDiameter: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The walls leave a hollow above the base.",
        },
        {
          terms: { rimDiameter: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The walls leave a mouth at the rim.",
        },
        {
          terms: { bellyDiameter: 1, baseDiameter: -1 },
          minimum: 0,
          reason: "The wall leans out from the base to its belly.",
        },
        {
          terms: { bellyDiameter: 1, rimDiameter: -1 },
          minimum: 0,
          reason: "The wall is widest at its belly, not at its rim.",
        },
        {
          terms: { height: 1, floorThickness: -1, wallThickness: -1 },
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
            ring(floor, scaled(0.5, base)),
            ring(up(0.12), between(base, belly, 0.5)),
            ring(up(0.25), between(base, belly, 0.84)),
            ring(up(BELLY), bellyRadius),
            ring(up(0.6), between(belly, rim, 0.18)),
            ring(up(0.75), between(belly, rim, 0.58)),
            ring(up(0.87), between(belly, rim, 0.92)),
            ring(up(LIP), rimRadius),
            {
              y: height,
              outer: difference(rimRadius, scaled(ROUND, wall)),
              inner: difference(rimRadius, scaled(1 - ROUND, wall)),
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
        id: "innerRim",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: difference(rimRadius, wall), y: up(LIP) },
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
          offset: { x: difference(rimRadius, scaled(0.5, wall)), y: height },
        },
        width: scaled(1 - 2 * ROUND, wall),
      },
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
