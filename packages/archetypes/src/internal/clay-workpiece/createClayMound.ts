import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { mul } from "../hobby-geometry/hobbyGeometry";
import { CLAY_WORKPIECE_BANDS } from "./CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_OPTIONS } from "./CLAY_WORKPIECE_OPTIONS";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;

/** The share of the height at which the mound's shoulder stands. */
const SHOULDER: number = 0.7;

/** The domed top's radius as a share of the shoulder's. */
const CROWN: number = 0.6;

/** A thrown lump of clay, centred and domed. */
export function createClayMound(
  params: AutoMovieArchetypeClayWorkpiece.IMoundParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const base = { dimension: "baseDiameter" } as const;
  const shoulder = { dimension: "shoulderDiameter" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const baseRadius = mul(0.5, base);
  const shoulderRadius = mul(0.5, shoulder);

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
      align: { y: { share: SHOULDER } },
      offset: { x: mul(side, shoulderRadius) },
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
          terms: { baseDiameter: 1, shoulderDiameter: -1 },
          minimum: 0,
          reason: "A centred lump narrows upward from its base.",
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
            { y: 0, outer: mul(0.9, baseRadius) },
            { y: mul(0.15, height), outer: baseRadius },
            { y: mul(SHOULDER, height), outer: shoulderRadius },
            { y: height, outer: mul(CROWN, shoulderRadius) },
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
        width: mul(0.9, base),
        depth: mul(0.9, base),
      },
      wall("outerWallLeft", 1),
      wall("outerWallRight", -1),
      {
        id: "rimTop",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "lump", align: { y: "max" } },
        width: mul(CROWN, shoulder),
        depth: mul(CROWN, shoulder),
      },
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
