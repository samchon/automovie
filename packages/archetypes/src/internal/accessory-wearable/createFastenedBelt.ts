import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";
import { beltBuckle } from "./beltBuckle";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * The belt closed round an oval waist whose axis is vertical, its buckle at the
 * front and its tongue passed through the buckle toward `+X`.
 */
export function createFastenedBelt(
  params: AutoMovieArchetypeAccessoryWearable.IFastenedBeltParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessoryWearable.Affordance,
  Dimension
> {
  const buckleWidth = quantity("buckleWidth");
  const thickness = quantity("thickness");
  const width = quantity("width");
  const middle = scaled(0.5, buckleWidth);
  const side = scaled(0.5, quantity("breadth"));
  const front = scaled(0.5, quantity("depth"));
  const oval = (layers: number, from: number, to: number, segments: number) => ({
    center: { x: 0, y: 0 },
    radii: {
      x: sum(side, scaled(layers, thickness)),
      y: sum(front, scaled(layers, thickness)),
    },
    from,
    to,
    segments,
  });
  /** A piece of leather over the strap, in layers out from the waist. */
  const over = (
    id: string,
    layers: { inner: number; outer: number },
    arc: { from: number; to: number; segments: number },
    depth: Amount,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "extrusion",
      outer: [
        oval(layers.outer, arc.from, arc.to, arc.segments),
        oval(layers.inner, arc.to, arc.from, arc.segments),
      ],
      depth,
    },
    color: "#3a2a1e",
    surface: "leather",
  });
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "strap",
      shape: {
        type: "extrusion",
        outer: [oval(1, 0, 360, 72)],
        holes: [[oval(0, 0, 360, 72)]],
        depth: width,
      },
      color: "#3a2a1e",
      surface: "leather",
    },
    over("tongue", { inner: 1, outer: 2 }, { from: 45, to: 90, segments: 9 }, width),
    over(
      "keeper",
      { inner: 0.5, outer: 3 },
      { from: 68, to: 72, segments: 1 },
      sum(width, scaled(2, thickness)),
    ),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "belt",
    name: "fastened belt",
    draw: {
      family: "accessoryWearable",
      units: ACCESSORY_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "fastenedBelt", options: ACCESSORY_LIMITS } },
      constraints: [
        {
          terms: { buckleWidth: 1, width: -1, thickness: -2 },
          minimum: 0,
          reason: "The strap passes through the buckle's frame.",
        },
        {
          terms: { breadth: 1, buckleWidth: -4 },
          minimum: 0,
          reason: "The keeper lies beside the buckle.",
        },
        {
          terms: { width: 1, thickness: -4 },
          minimum: 0,
          reason: "A strap is wider than it is thick.",
        },
      ],
    },
    parts: [
      ...parts,
      beltBuckle(),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          round: true,
          from: {
            part: "buckle",
            offset: { x: scaled(-0.45, buckleWidth), z: scaled(0.5, thickness) },
          },
          to: {
            part: "buckle",
            offset: { x: scaled(0.45, buckleWidth), z: scaled(0.5, thickness) },
          },
        },
        color: "#c9ccd0",
        surface: "steel",
      },
    ],
    connections: [
      ...parts.map((part) => ({
        parent: { part: null, offset: { y: middle }, turn: { x: 90 } },
        child: { part: part.id },
      })),
      {
        parent: {
          part: null,
          offset: { y: middle, z: sum(front, scaled(2, thickness)) },
        },
        child: { part: "buckle" },
      },
    ],
    sites: [
      {
        id: "buckle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "buckle",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: buckleWidth,
      },
      {
        id: "pin",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "pin",
          station: { at: 1 },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "tongueTip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "tongue",
          align: { x: "max", y: "min", z: "center" },
          axes: "model",
          facing: {
            out: { x: side, y: 0, z: scaled(-1, front) },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "strapLoops",
        kind: "socket",
        at: {
          part: "keeper",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "waistWear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        depth: width,
      },
    ],
    physics: {
      mass: quantity("mass"),
      material: "leather",
      acoustic: "soft",
    },
  };
}
