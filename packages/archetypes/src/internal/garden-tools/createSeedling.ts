import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

type Affordance = AutoMovieArchetypeGardenTool.Affordance;
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

const POT: string = "#a5522f";

/** How much each seed leaf rises from the level, degrees. */
const LEAF_RISE: number = 20;

/**
 * A seedling in an open nursery pot: the floor, the flaring wall with a rolled
 * rim, the rootball filling it, one stem and two seed leaves.
 */
export function createSeedling(
  params: AutoMovieArchetypeGardenTool.ISeedlingParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const potTop = { dimension: "potTopDiameter" } as const;
  const potBottom = { dimension: "potBottomDiameter" } as const;
  const potHeight = { dimension: "potHeight" } as const;
  const wall = { dimension: "potWall" } as const;
  const stemHeight = { dimension: "stemHeight" } as const;
  const stemDiameter = { dimension: "stemDiameter" } as const;
  const leafLength = { dimension: "leafLength" } as const;
  const leafWidth = { dimension: "leafWidth" } as const;
  const mass = { dimension: "mass" } as const;

  const topRadius = mul(0.5, potTop);
  const bottomRadius = mul(0.5, potBottom);
  const innerTop = sub(topRadius, wall);
  const innerBottom = sub(bottomRadius, wall);
  const stemTop = add(potHeight, stemHeight);
  const leaf = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "ellipsoid",
      radii: {
        x: mul(0.5, leafLength),
        y: mul(0.05, leafWidth),
        z: mul(0.5, leafWidth),
      },
      latitudes: 6,
      longitudes: 12,
    },
    color: "#4f8b3a",
  });
  const hang = (
    name: string,
    end: "min" | "max",
    turn: number,
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset: { y: stemTop }, turn: { z: turn } },
    child: { part: name, align: { x: end } },
  });
  const rimTube: Value = mul(0.5, wall);

  return {
    type: "model",
    location,
    id: id ?? "seedling",
    name: "potted seedling",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.seedling,
      choices: {
        kind: { value: "seedling", options: GARDEN_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { potBottomDiameter: 1, potWall: -2 },
          minimum: 0,
          reason: "The pot's walls leave room inside its bottom.",
        },
        {
          terms: { potTopDiameter: 1, potBottomDiameter: -1 },
          minimum: 0,
          reason: "A nursery pot flares upward.",
        },
        {
          terms: { potHeight: 1, potWall: -1 },
          minimum: 0,
          reason: "The pot's walls rise above its floor.",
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
            { y: 0, outer: bottomRadius },
            { y: wall, outer: bottomRadius },
          ],
        },
        color: POT,
      },
      {
        id: "pot",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: wall, outer: bottomRadius, inner: innerBottom },
            { y: potHeight, outer: topRadius, inner: innerTop },
          ],
        },
        color: POT,
      },
      {
        id: "rim",
        shape: {
          type: "torus",
          radius: sub(topRadius, rimTube),
          tube: rimTube,
          segments: 32,
        },
        color: POT,
      },
      {
        id: "rootball",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: wall, outer: innerBottom },
            { y: potHeight, outer: innerTop },
          ],
        },
        color: "#4a3323",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: mul(0.5, stemDiameter),
          from: { part: null, offset: { y: potHeight } },
          to: { part: null, offset: { y: stemTop } },
        },
        color: "#6da84a",
      },
      leaf("leafLeft"),
      leaf("leafRight"),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: potHeight } },
        child: { part: "rim", align: { y: "min" } },
      },
      hang("leafLeft", "min", LEAF_RISE),
      hang("leafRight", "max", -LEAF_RISE),
    ],
    sites: [
      {
        id: "pot",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "pot",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: mul(0.5, add(potTop, potBottom)),
        length: sub(potHeight, wall),
      },
      {
        id: "stem",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "stem",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: stemDiameter,
        length: stemHeight,
      },
      {
        id: "rootball",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "rootball", align: { y: "max" } },
        width: mul(2, innerTop),
        depth: mul(2, innerTop),
      },
    ],
    stands: true,
    physics: {
      mass,
      material: "composite",
      acoustic: "soft",
    },
  };
}
