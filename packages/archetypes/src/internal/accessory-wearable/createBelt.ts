import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";
import { BELT_COLORS } from "./BELT_COLORS";
import { beltBuckle } from "./beltBuckle";

/**
 * An open belt lying flat along X on Y zero, its buckle at the `+X` end and its
 * tongue toward `-X`.
 */
export function createBelt(
  params: AutoMovieArchetypeAccessoryWearable.IBeltParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessoryWearable.Affordance,
  Dimension
> {
  const { colors, ...authored } = params;
  const { leather, metal } = { ...BELT_COLORS, ...colors };
  const hide = { color: leather, surface: "leather" } as const;
  const width = quantity("width");
  const buckleWidth = quantity("buckleWidth");
  const thickness = quantity("thickness");
  const half = scaled(0.5, width);
  const west = scaled(-0.5, quantity("length"));
  const frame = scaled(0.5, quantity("length"));
  const buckle = difference(frame, scaled(0.5, buckleWidth));
  const east = sum(difference(frame, buckleWidth), scaled(0.5, thickness));
  const keeper = difference(east, scaled(1.5, buckleWidth));
  const side = sum(half, thickness);
  // The pin is as thick as the strap and lies on it and on the frame.
  const lying = scaled(1.5, thickness);
  const across = (x: Amount, reach: Amount): Node<IAutoMovieModelPoint>[] => [
    { x, y: 0, z: scaled(-1, reach) },
    { x, y: 0, z: reach },
    { x, y: thickness, z: reach },
    { x, y: thickness, z: scaled(-1, reach) },
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "belt",
    name: "belt",
    draw: {
      family: "accessoryWearable",
      units: ACCESSORY_UNITS,
      seed,
      fixed: authored,
      choices: { kind: { value: "belt", options: ACCESSORY_LIMITS } },
      // @todo The strap is sewn round the buckle's bar, so it meets the frame it
      // passes. A relation that names the frame's hole replaces the middle row.
      constraints: [
        {
          terms: { length: 1, width: -1, buckleWidth: -3 },
          minimum: 0,
          reason: "A strap runs between the tongue and the keeper.",
        },
        {
          terms: { buckleWidth: 1, width: -1, thickness: -2 },
          minimum: 0,
          reason: "The strap passes through the buckle's frame.",
        },
        {
          terms: { width: 1, thickness: -4 },
          minimum: 0,
          reason: "A strap is wider than it is thick.",
        },
      ],
    },
    parts: [
      {
        id: "strap",
        shape: {
          type: "loft",
          outer: [
            across(west, scaled(0.25, width)),
            across(sum(west, scaled(0.5, width)), half),
            across(east, half),
          ],
        },
        ...hide,
        ...sheetOf(params.sheet, "x", ["buckle"]),
      },
      beltBuckle(metal),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          round: true,
          from: { part: null, offset: { x: east, y: lying } },
          to: {
            part: null,
            offset: { x: difference(frame, scaled(0.5, thickness)), y: lying },
          },
        },
        color: metal,
        surface: "steel",
      },
      {
        id: "keeper",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, side), y: 0 },
            { x: side, y: 0 },
            { x: side, y: scaled(3, thickness) },
            { x: scaled(-1, side), y: scaled(3, thickness) },
          ],
          holes: [
            [
              { x: scaled(-1, half), y: thickness },
              { x: half, y: thickness },
              { x: half, y: scaled(2, thickness) },
              { x: scaled(-1, half), y: scaled(2, thickness) },
            ],
          ],
          depth: scaled(2, thickness),
        },
        ...hide,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: buckle, y: scaled(0.5, thickness) },
          turn: { x: 90 },
        },
        child: { part: "buckle" },
      },
      {
        parent: { part: null, offset: { x: keeper }, turn: { y: 90 } },
        child: { part: "keeper" },
      },
    ],
    // The pin turns about the bar the strap is sewn round, its tip up and back.
    joints: [
      {
        id: "pinHinge",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: east, y: lying },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity("pinTravel"),
        carries: ["pin"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "buckle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "buckle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "tongueTip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: west, y: scaled(0.5, thickness) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "strapLoops",
        kind: "socket",
        at: {
          part: null,
          offset: { x: keeper, y: scaled(1.5, thickness) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "waistWear",
        kind: "socket",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "leather",
      acoustic: "soft",
    },
  };
}
type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
