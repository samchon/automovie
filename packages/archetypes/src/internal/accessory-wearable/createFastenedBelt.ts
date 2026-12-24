import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";
import { BELT_BUCKLE } from "./BELT_BUCKLE";
import { BELT_COLORS } from "./BELT_COLORS";
import { BELT_KEEPER } from "./BELT_KEEPER";
import { BELT_LAP } from "./BELT_LAP";
import { beltBuckle } from "./beltBuckle";

/**
 * The belt closed round an oval waist whose axis is vertical, its buckle at the
 * front and its tongue passed through the buckle toward `+X`.
 *
 * It fits a waist whose breadth and depth were measured. An open belt closes by itself
 * round a waist of which only the length is known.
 */
export function createFastenedBelt(
  params: AutoMovieArchetypeAccessoryWearable.IFastenedBeltParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessoryWearable.Affordance,
  Dimension
> {
  const {
    keeper = BELT_KEEPER,
    lap = BELT_LAP,
    colors,
    buckle: frameOf,
    ...authored
  } = params;
  const buckle = { ...BELT_BUCKLE, ...frameOf };
  const { leather, metal } = { ...BELT_COLORS, ...colors };
  const buckleWidth = quantity("buckleWidth");
  const thickness = quantity("thickness");
  const width = quantity("width");
  const middle = scaled(0.5, buckleWidth);
  /** Where the tongue ends on the oval, degrees from its `+X` side. */
  const end = 90 - lap;
  const pieces = Math.ceil(lap / STEP);
  /** From the buckle's middle to the middle of its bar on either side. */
  const bar = difference(middle, scaled(0.5 * buckle.bar, thickness));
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
  // Clear of the buckle's side by half its own width.
  const beside = sum(middle, scaled(keeper.width, thickness));
  const bands: Node<IAutoMovieModelElement>[] = [
    {
      id: "strap",
      shape: {
        type: "extrusion",
        outer: [oval(1, 0, 360, 72)],
        holes: [[oval(0, 0, 360, 72)]],
        depth: width,
      },
      color: leather,
      surface: "leather",
    },
    {
      id: "tongue",
      shape: {
        type: "extrusion",
        outer: [oval(2, end, 90, pieces), oval(1, 90, end, pieces)],
        depth: width,
      },
      color: leather,
      surface: "leather",
    },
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
      fixed: authored,
      choices: { kind: { value: "fastenedBelt", options: ACCESSORY_LIMITS } },
      // The first row keeps the strap within the buckle's opening.
      constraints: [
        {
          terms: { buckleWidth: 1, width: -1, thickness: -2 * buckle.bar },
          minimum: 0,
          reason: "The strap passes through the buckle's frame.",
        },
        {
          terms: { width: 1, thickness: -1 },
          minimum: 0,
          reason: "A strap is wider than it is thick.",
        },
      ],
    },
    parts: [
      ...bands,
      {
        id: "keeper",
        shape: {
          type: "box",
          width: scaled(keeper.width, thickness),
          height: scaled(keeper.height, thickness),
          depth: sum(width, scaled(2, thickness)),
        },
        color: leather,
        surface: "leather",
      },
      beltBuckle(metal, buckle),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          round: true,
          from: {
            part: "buckle",
            offset: { x: scaled(-1, bar), z: scaled(0.5, thickness) },
          },
          to: {
            part: "buckle",
            offset: { x: bar, z: scaled(0.5, thickness) },
          },
        },
        color: metal,
        surface: "steel",
      },
    ],
    connections: [
      ...bands.map((part) => ({
        parent: { part: null, offset: { y: middle }, turn: { x: 90 } },
        child: { part: part.id },
      })),
      {
        // The keeper lies on the tongue beside the buckle and holds it and the
        // strap. A waist too narrow for that has no tongue there.
        parent: {
          part: "tongue",
          cast: {
            from: {
              part: null,
              // One thickness in front of the tongue, which is the second layer.
              offset: { x: beside, y: middle, z: sum(front, scaled(3, thickness)) },
            },
            toward: { x: 0, y: 0, z: -1 },
          },
          // One thickness of it lies over the tongue.
          offset: { y: scaled(1 - keeper.height / 2, thickness) },
        },
        child: { part: "keeper" },
      },
      {
        parent: {
          part: null,
          offset: { y: middle, z: sum(front, scaled(2, thickness)) },
        },
        child: { part: "buckle" },
      },
    ],
    sites: touching([
      {
        id: "buckle",
        symmetry: "none",
        at: {
          part: "buckle",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: buckleWidth,
      },
      {
        id: "pin",
        symmetry: "none",
        at: {
          part: "pin",
          station: { at: 1 },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
      },
      {
        id: "tongueTip",
        symmetry: "none",
        at: {
          part: "tongue",
          align: { x: "max", y: "min", z: "center" },
          axes: "model",
          facing: {
            // Along the oval where the tongue ends.
            out: {
              x: scaled(Math.cos((lap * Math.PI) / 180), side),
              y: 0,
              z: scaled(-Math.sin((lap * Math.PI) / 180), front),
            },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: thickness,
      },
      {
        id: "strapLoops",
        at: {
          part: "keeper",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "wear",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        depth: width,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "leather",
      acoustic: "soft",
    },
  };
}

/** Authored fineness: degrees of the oval that one flat piece covers. */
const STEP: number = 5;

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
