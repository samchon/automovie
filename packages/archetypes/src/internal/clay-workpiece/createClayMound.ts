import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CLAY_WORKPIECE_BANDS } from "./CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_OPTIONS } from "./CLAY_WORKPIECE_OPTIONS";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;

/** The share of the height at which the mound is widest. */
const BELLY: number = 0.3;

/** The flat of the crown as a share of the widest diameter. */
const CROWN: number = 0.2;

/** The dome above the belly: height and radius shares. */
const DOME: readonly Readonly<{ up: number; out: number }>[] = [
  { up: BELLY, out: 1 },
  { up: 0.5, out: 0.96 },
  { up: 0.7, out: 0.84 },
  { up: 0.85, out: 0.66 },
  { up: 0.95, out: 0.42 },
  { up: 1, out: CROWN },
];

/** A lump of clay centred on the wheel: a low belly under a smooth dome. */
export function createClayMound(
  params: AutoMovieArchetypeClayWorkpiece.IMoundParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const base = { dimension: "baseDiameter" } as const;
  const belly = { dimension: "bellyDiameter" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const bellyRadius = scaled(0.5, belly);

  const wall = (
    name: "outerWallLeft" | "outerWallRight",
    side: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<Affordance>,
    Dimension
  > => ({
    id: name,
    kind: "surface",
    direction: "normal",
    symmetry: "none",
    at: {
      part: "lump",
      align: { y: "min" },
      offset: { x: scaled(side, bellyRadius), y: scaled(BELLY, height) },
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  });

  return {
    type: "model",
    location,
    id: id ?? "clayWorkpiece",
    name: "clay mound",
    draw: {
      family: "clayWorkpiece",
      units: CLAY_WORKPIECE_UNITS,
      seed,
      fixed,
      bands: CLAY_WORKPIECE_BANDS.mound,
      choices: {
        kind: { value: "mound", options: CLAY_WORKPIECE_OPTIONS },
      },
      constraints: [
        {
          terms: { bellyDiameter: 1, baseDiameter: -1 },
          minimum: 0,
          reason: "A centred lump bulges above the wheel it is pressed on.",
        },
      ],
    },
    parts: [
      {
        id: "lump",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.5, base) },
            {
              y: scaled(0.1, height),
              outer: sum(scaled(0.15, base), scaled(0.35, belly)),
            },
            ...DOME.map(({ up, out }) => ({
              y: scaled(up, height),
              outer: scaled(out, bellyRadius),
            })),
          ],
        },
        color: "#9c6b4a",
      },
    ],
    sites: [
      {
        id: "baseMount",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: {
          part: "lump",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: base,
        depth: base,
      },
      wall("outerWallLeft", 1),
      wall("outerWallRight", -1),
      {
        id: "rimTop",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "lump", align: { y: "max" } },
        width: scaled(CROWN, belly),
        depth: scaled(CROWN, belly),
      },
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
