import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { HAND_FAN_LIMITS } from "./HAND_FAN_LIMITS";
import { HAND_FAN_UNITS } from "./HAND_FAN_UNITS";

type Dimension = AutoMovieArchetypeHandFan.Dimension;
type Affordance = AutoMovieArchetypeHandFan.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const WOOD: string = "#6b4a2f";
const PAPER: string = "#c9b48a";

/** Ribs stacked behind one another on a rivet, each turning about its foot. */
export function createFoldingFan(
  params: AutoMovieArchetypeHandFan.IFoldingParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ribs, ...fixed } = params;
  const radius = wornSize("radius");
  const ribWidth = wornSize("ribWidth");
  const leafWidth = wornSize("leafWidth");
  const thickness = wornSize("thickness");
  const pivot = wornScale(0.5, ribWidth);
  const count: number = ribs;
  const layers: number[] = Array.from({ length: count }, (_, i) => i);
  const half = wornScale(0.5, ribWidth);
  const halfLeaf = wornScale(0.5, leafWidth);
  const middle = wornScale(0.5, radius);
  const depthAt = (i: number) => wornScale(2 * i, thickness);
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "rivet",
      shape: {
        type: "strut",
        radius: half,
        from: {
          part: null,
          offset: { y: pivot, z: wornScale(-1, thickness) },
        },
        to: {
          part: null,
          offset: { y: pivot, z: wornScale(2 * count, thickness) },
        },
      },
      color: "#8a8d91",
      surface: "steel",
    },
    ...layers.flatMap((i): Node<IAutoMovieModelElement>[] => [
      {
        id: `rib${i}`,
        shape: {
          type: "extrusion",
          outer: [
            { x: wornScale(-1, half), y: 0 },
            { x: half, y: 0 },
            { x: half, y: radius },
            { x: wornScale(-1, half), y: radius },
          ],
          depth: thickness,
        },
        color: WOOD,
        surface: "wood",
      },
      {
        id: `leaf${i}`,
        shape: {
          type: "extrusion",
          outer: [
            { x: wornScale(-1, half), y: middle },
            { x: half, y: middle },
            { x: halfLeaf, y: radius },
            { x: wornScale(-1, halfLeaf), y: radius },
          ],
          depth: thickness,
        },
        color: PAPER,
        density: 0.3,
      },
    ]),
  ];
  const connections: Node<IAutoMovieModelConnection>[] = layers.flatMap(
    (i): Node<IAutoMovieModelConnection>[] => [
      {
        parent: { part: null, offset: { y: pivot, z: depthAt(i) } },
        child: { part: `rib${i}` },
      },
      {
        parent: {
          part: null,
          offset: { y: pivot, z: wornAdd(depthAt(i), thickness) },
        },
        child: { part: `leaf${i}` },
      },
    ],
  );
  const joint = (i: number): AutoMovieArchetypeHandFan.Affordance =>
    i === count - 1 ? "spread" : `rib${i}`;
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = layers
    .slice(1)
    .map((i): Node<IAutoMovieModelJoint<Affordance>> => ({
      id: joint(i),
      kind: "hinge",
      at: {
        part: null,
        offset: { y: pivot, z: depthAt(i) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      ...(i === count - 1
        ? { travel: wornSize("openAngle") }
        : {
            follows: {
              type: "ratio",
              id: "spread",
              ratio: i / (count - 1),
            },
          }),
      carries: [`rib${i}`, `leaf${i}`],
      rides: null,
    }));
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "grip",
      kind: "handle",
      symmetry: "half",
      at: {
        part: "rib0",
        align: { y: "min" },
        offset: { y: wornScale(0.25, radius) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "precision",
      aperture: ribWidth,
      length: wornScale(0.25, radius),
    },
    {
      id: "tip",
      kind: "socket",
      at: {
        part: `rib${count - 1}`,
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "face",
      kind: "surface",
      direction: "normal",
      at: {
        part: null,
        offset: {
          y: wornAdd(pivot, wornSub(radius, wornScale(0.25, radius))),
          z: wornScale(2 * count, thickness),
        },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: radius,
      depth: radius,
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "handFan",
    name: "folding fan",
    draw: {
      family: "handFan",
      units: HAND_FAN_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "folding", options: HAND_FAN_LIMITS } },
      constraints: [
        {
          terms: { leafWidth: 1, ribWidth: -1 },
          minimum: 0,
          reason: "The leaf panel is wider than the rib that holds it.",
        },
      ],
    },
    parts,
    connections,
    joints,
    stands: true,
    sites,
    physics: { mass: wornSize("mass"), material: "wood" },
  };
}
