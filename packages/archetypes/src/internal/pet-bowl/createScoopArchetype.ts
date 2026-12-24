import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { touching } from "../contact-surfaces/touching";
import { PET_BOWL_BANDS } from "./PET_BOWL_BANDS";
import { PET_BOWL_OPTIONS } from "./PET_BOWL_OPTIONS";
import { PET_BOWL_UNITS } from "./PET_BOWL_UNITS";

type Dimension = AutoMovieArchetypePetBowl.Dimension;
type Affordance = AutoMovieArchetypePetBowl.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const COLORS = { cup: "#d9dde0", handle: "#3a2a1e" };

/** A hollow food-scoop cup open at the top with a straight handle. */
export function createScoopArchetype(
  params: AutoMovieArchetypePetBowl.IScoopParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    colors,
    ...fixed
  } = params;
  const { cup, handle } = { ...COLORS, ...colors };
  const cupDiameter = { dimension: "cupDiameter" } as const;
  const cupBaseDiameter = { dimension: "cupBaseDiameter" } as const;
  const cupDepth = { dimension: "cupDepth" } as const;
  const wallThickness = { dimension: "wallThickness" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleThickness = { dimension: "handleThickness" } as const;
  const cupRadius = {
    operator: "*",
    left: 0.5,
    right: cupDiameter,
  } as const;
  const baseRadius = {
    operator: "*",
    left: 0.5,
    right: cupBaseDiameter,
  } as const;
  const floorOuter = {
    operator: "+",
    left: baseRadius,
    right: wallThickness,
  } as const;
  const wallInner = {
    operator: "-",
    left: cupRadius,
    right: wallThickness,
  } as const;
  const wallHeight = {
    operator: "-",
    left: cupDepth,
    right: wallThickness,
  } as const;
  const negativeWall = {
    operator: "*",
    left: -1,
    right: wallThickness,
  } as const;
  const halfWall = {
    operator: "*",
    left: 0.5,
    right: wallThickness,
  } as const;
  const negativeHalfWall = {
    operator: "*",
    left: -1,
    right: halfWall,
  } as const;
  const tipZ = {
    operator: "-",
    left: handleLength,
    right: halfWall,
  } as const;
  const handleHalfWidth = {
    operator: "*",
    left: 0.5,
    right: handleWidth,
  } as const;
  const handleHalfThickness = {
    operator: "*",
    left: 0.5,
    right: handleThickness,
  } as const;
  const root = {
    part: "wall",
    align: { y: "max", z: "max" },
    offset: { y: negativeWall, z: negativeHalfWall },
  } as const;
  const tip = {
    part: "wall",
    align: { y: "max", z: "max" },
    offset: { y: negativeWall, z: tipZ },
  } as const;
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: {
        type: "cylinder",
        radius: floorOuter,
        height: wallThickness,
      },
      color: cup,
      surface: "plastic",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: floorOuter, inner: baseRadius },
          { y: wallHeight, outer: cupRadius, inner: wallInner },
        ],
      },
      color: cup,
      surface: "plastic",
    },
    {
      id: "handle",
      shape: {
        type: "oval",
        across: handleHalfWidth,
        along: handleHalfThickness,
        sides: 12,
        latitudes: 3,
        from: root,
        to: tip,
      },
      color: handle,
      surface: "plastic",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
    {
      parent: { part: "floor", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "grip",
      kind: "handle",
      symmetry: "half",
      at: {
        part: "handle",
        align: { y: "center" },
        axes: "model",
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: "y",
        },
      },
      grip: "power",
      aperture: handleThickness,
      length: handleLength,
    },
    {
      id: "cup",
      kind: "surface",
      direction: "normal",
      at: { part: "floor", align: { y: "max" } },
      width: cupBaseDiameter,
      depth: cupBaseDiameter,
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "petBowl",
    name: "food scoop",
    draw: {
      family: "petBowl",
      units: PET_BOWL_UNITS,
      seed,
      fixed,
      bands: PET_BOWL_BANDS.foodScoop,
      choices: {
        kind: {
          value: "foodScoop",
          options: PET_BOWL_OPTIONS,
        },
      },
      constraints: [
        {
          terms: { cupDiameter: 1, cupBaseDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason: "The cup wall widens from its floor to its open rim.",
        },
        {
          terms: { cupDepth: 1, wallThickness: -1 },
          minimum: 0,
          reason: "The wall rises above the cup's solid floor.",
        },
      ],
    },
    parts,
    connections,
    sites: touching(sites),
    physics: {
      mass: { dimension: "mass" },
      material: "plastic",
      rests: "plastic",
    },
  };
}
