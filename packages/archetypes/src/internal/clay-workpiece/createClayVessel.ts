import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { CLAY_WORKPIECE_BANDS } from "./CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_OPTIONS } from "./CLAY_WORKPIECE_OPTIONS";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;

const CLAY: string = "#9c6b4a";

/** A thrown vessel: a solid floor, a flaring wall and a rounded rim. */
export function createClayVessel(
  params: AutoMovieArchetypeClayWorkpiece.IVesselParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const base = { dimension: "baseDiameter" } as const;
  const rim = { dimension: "rimDiameter" } as const;
  const height = { dimension: "height" } as const;
  const wall = { dimension: "wallThickness" } as const;
  const floor = { dimension: "floorThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const baseRadius = mul(0.5, base);
  const rimRadius = mul(0.5, rim);
  const rimTube = mul(0.5, wall);
  const rimCentre = sub(rimRadius, rimTube);
  const wallTop = sub(height, wall);

  const outer = (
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
      part: "wall",
      align: { y: "center" },
      offset: { x: mul(side * 0.5, add(baseRadius, rimRadius)) },
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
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
          terms: { height: 1, floorThickness: -1, wallThickness: -1 },
          minimum: 0,
          reason: "The wall rises between the floor and the rim.",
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
            { y: 0, outer: baseRadius },
            { y: floor, outer: baseRadius },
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
            { y: floor, outer: baseRadius, inner: sub(baseRadius, wall) },
            { y: wallTop, outer: rimRadius, inner: sub(rimRadius, wall) },
          ],
        },
        color: CLAY,
      },
      {
        id: "rim",
        shape: {
          type: "torus",
          radius: rimCentre,
          tube: rimTube,
          segments: 32,
        },
        color: CLAY,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: wallTop } },
        child: { part: "rim", align: { y: "min" } },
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
      outer("outerWallLeft", 1),
      outer("outerWallRight", -1),
      {
        id: "innerRim",
        kind: "socket",
        at: {
          part: "rim",
          align: { y: "center" },
          offset: { x: sub(rimRadius, wall) },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "rimTop",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "rim",
          align: { y: "max" },
          offset: { x: rimCentre },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: wall,
      },
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
