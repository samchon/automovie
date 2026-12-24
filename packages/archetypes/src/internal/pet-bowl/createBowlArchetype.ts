import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { circlePoints } from "../contact-surfaces/circlePoints";
import { touching } from "../contact-surfaces/touching";
import { PET_BOWL_BANDS } from "./PET_BOWL_BANDS";
import { PET_BOWL_OPTIONS } from "./PET_BOWL_OPTIONS";
import { PET_BOWL_UNITS } from "./PET_BOWL_UNITS";

type Dimension = AutoMovieArchetypePetBowl.Dimension;
type Affordance = AutoMovieArchetypePetBowl.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const COLORS = { shell: "#5d7f8c", foot: "#2c2f33" };

/** A hollow weighted floor bowl on a separate rubber foot ring. */
export function createBowlArchetype(
  params: AutoMovieArchetypePetBowl.IBowlParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    colors,
    ...fixed
  } = params;
  const { shell, foot } = { ...COLORS, ...colors };
  const baseDiameter = { dimension: "baseDiameter" } as const;
  const rimDiameter = { dimension: "rimDiameter" } as const;
  const floorDiameter = { dimension: "floorDiameter" } as const;
  const height = { dimension: "height" } as const;
  const wallThickness = { dimension: "wallThickness" } as const;
  const floorThickness = { dimension: "floorThickness" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const baseRadius = {
    operator: "*",
    left: 0.5,
    right: baseDiameter,
  } as const;
  const rimRadius = {
    operator: "*",
    left: 0.5,
    right: rimDiameter,
  } as const;
  const floorRadius = {
    operator: "*",
    left: 0.5,
    right: floorDiameter,
  } as const;
  const footTube = {
    operator: "*",
    left: 0.5,
    right: footHeight,
  } as const;
  const footRadius = {
    operator: "-",
    left: baseRadius,
    right: footTube,
  } as const;
  const rimTube = {
    operator: "*",
    left: 0.5,
    right: wallThickness,
  } as const;
  const rimOuter = {
    operator: "+",
    left: rimRadius,
    right: wallThickness,
  } as const;
  const rimRadiusCentre = {
    operator: "+",
    left: rimRadius,
    right: rimTube,
  } as const;
  const wallHeight = {
    operator: "-",
    left: height,
    right: {
      operator: "+",
      left: footHeight,
      right: {
        operator: "+",
        left: floorThickness,
        right: wallThickness,
      },
    },
  } as const;
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "foot",
      shape: {
        type: "torus",
        radius: footRadius,
        tube: footTube,
        segments: 48,
      },
      color: foot,
      surface: "rubber",
    },
    {
      id: "floor",
      shape: {
        type: "cylinder",
        radius: baseRadius,
        height: floorThickness,
      },
      color: shell,
      surface: "plastic",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: baseRadius, inner: floorRadius },
          { y: wallHeight, outer: rimOuter, inner: rimRadius },
        ],
      },
      color: shell,
      surface: "plastic",
    },
    {
      id: "rim",
      shape: {
        type: "torus",
        radius: rimRadiusCentre,
        tube: rimTube,
        segments: 48,
      },
      color: shell,
      surface: "plastic",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "foot", align: { y: "min" } } },
    {
      parent: { part: "foot", align: { y: "max" } },
      child: { part: "floor", align: { y: "min" } },
    },
    {
      parent: { part: "floor", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
    {
      parent: { part: "wall", align: { y: "max" } },
      child: { part: "rim", align: { y: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "rimGrip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "rim",
        align: { y: "max", z: "max" },
        offset: { z: { operator: "*", left: -1, right: rimTube } },
        axes: "model",
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: { x: 1, y: 0, z: 0 },
        },
      },
      grip: "precision",
      aperture: wallThickness,
      // The whole rim, whose middle lies behind this place on it.
      surface: {
        type: "line",
        points: circlePoints<Dimension>(rimRadiusCentre, 24).map(({ x, z }) => ({
          x,
          y: scaled<Dimension>(-1, rimTube),
          z: difference<Dimension>(z, rimRadiusCentre),
        })),
        closed: true,
        radius: rimTube,
      },
    },
    {
      id: "inside",
      kind: "surface",
      direction: "normal",
      at: { part: "floor", align: { y: "max" } },
      width: floorDiameter,
      depth: floorDiameter,
    },
    {
      id: "base",
      kind: "surface",
      direction: "normal",
      at: {
        part: "foot",
        align: { y: "min" },
        axes: "model",
        facing: {
          out: { x: 0, y: -1, z: 0 },
          along: { x: 1, y: 0, z: 0 },
        },
      },
      width: baseDiameter,
      depth: baseDiameter,
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "petBowl",
    name: "floor bowl",
    draw: {
      family: "petBowl",
      units: PET_BOWL_UNITS,
      seed,
      fixed,
      bands: PET_BOWL_BANDS.bowl,
      choices: {
        kind: {
          value: "bowl",
          options: PET_BOWL_OPTIONS,
        },
      },
      constraints: [
        {
          terms: { baseDiameter: 1, rimDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason: "The base is wider than the outer rim of the bowl.",
        },
        {
          terms: { floorDiameter: 1, baseDiameter: -1 },
          maximum: 0,
          reason: "The inner floor is narrower than the base.",
        },
        {
          terms: { rimDiameter: 1, floorDiameter: -1 },
          minimum: 0,
          reason: "The inner wall narrows from the rim opening down to the flat floor.",
        },
        {
          terms: {
            height: 1,
            footHeight: -1,
            floorThickness: -1,
            wallThickness: -1,
          },
          minimum: 0,
          reason: "The wall rises above the floor between the foot ring and the rim.",
        },
        {
          terms: { baseDiameter: 1, footHeight: -2 },
          minimum: 0,
          reason: "The rubber foot ring is open in its middle.",
        },
      ],
    },
    parts,
    connections,
    sites: touching(sites),
    physics: {
      mass: { dimension: "mass" },
      material: "plastic",
      rests: "rubber",
    },
  };
}
