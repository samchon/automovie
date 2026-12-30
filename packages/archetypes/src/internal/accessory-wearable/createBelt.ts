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
import { BELT_BUCKLE } from "./BELT_BUCKLE";
import { BELT_COLORS } from "./BELT_COLORS";
import { BELT_LOOP } from "./BELT_LOOP";
import { BELT_TONGUE } from "./BELT_TONGUE";
import { beltClosure } from "./beltClosure";
import { beltDraw } from "./beltDraw";
import { beltBuckle } from "./beltBuckle";

/**
 * An open belt lying flat along X on Y zero, its buckle at the `+X` end and its
 * tongue toward `-X`.
 *
 * With a stated `waist` the channel `closed` bends the strap round it, its lower side
 * inward, until the tongue lies outside the strap in the buckle and the keeper. The
 * waist's front lies at the bar that the strap is sewn round, and its axis runs along Z.
 */
export function createBelt(
  params: AutoMovieArchetypeAccessoryWearable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessoryWearable.Affordance,
  Dimension
> {
  const {
    colors,
    waist,
    lap,
    length: stated,
    buckle: frameOf,
    loop: loopOf,
    tongue: tongueOf,
    ...authored
  } = params;
  const { bar, round: corner } = { ...BELT_BUCKLE, ...frameOf };
  const loop = { ...BELT_LOOP, ...loopOf };
  const tongue = { ...BELT_TONGUE, ...tongueOf };
  // A waist that is a length alone is as deep as it is broad.
  const room = waist;
  const { leather, metal } = { ...BELT_COLORS, ...colors };
  const hide = { color: leather, surface: "leather" } as const;
  const width = quantity("width");
  const buckleWidth = quantity("buckleWidth");
  const thickness = quantity("thickness");
  const breadth = quantity("breadth");
  const depth = quantity("depth");
  const closing = room !== undefined && params.sheet === undefined;
  const half = scaled(0.5, width);
  const west = scaled(-0.5, quantity("length"));
  const frame = scaled(0.5, quantity("length"));
  const buckle = difference(frame, scaled(0.5, buckleWidth));
  // The strap ends in the middle of the buckle's bar.
  const east = sum(
    difference(frame, buckleWidth),
    scaled(scaled<never>(0.5, bar), thickness),
  );
  const closure = closing
    ? beltClosure<Dimension>(east, west, breadth, depth, thickness)
    : undefined;
  const keeper = difference(east, scaled(loop.behind, buckleWidth));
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
      ...beltDraw(room, bar, loop, tongue, lap),
      seed,
      fixed: { ...authored, length: stated, ...(typeof room === "number" ? {} : room) },
      limits: ACCESSORY_LIMITS,
    },
    parts: [
      {
        id: "strap",
        shape: {
          type: "loft",
          outer: [
            across(west, scaled(scaled<never>(0.5, tongue.tip), width)),
            across(sum(west, scaled(tongue.taper, width)), half),
            across(east, half),
          ],
        },
        ...hide,
        ...sheetOf(params.sheet, "x", ["buckle"]),
      },
      beltBuckle(metal, { bar, round: corner }),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: scaled(0.5, thickness),
          round: true,
          from: { part: null, offset: { x: east, y: lying } },
          to: {
            part: null,
            offset: { x: difference(frame, scaled(scaled<never>(0.5, bar), thickness)), y: lying },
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
            { x: side, y: scaled(loop.height, thickness) },
            { x: scaled(-1, side), y: scaled(loop.height, thickness) },
          ],
          holes: [
            [
              { x: scaled(-1, half), y: thickness },
              { x: half, y: thickness },
              { x: half, y: scaled(2, thickness) },
              { x: scaled(-1, half), y: scaled(2, thickness) },
            ],
          ],
          depth: scaled(loop.width, thickness),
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
    fits: [
      { parts: ["strap", "buckle"], depth: scaled(scaled<never>(0.5, bar), thickness) },
      { parts: ["strap", "keeper"], depth: thickness },
    ],
    ...(closure && {
      bends: [{ part: "strap", ...closure.bend }],
      rig: closure.rig,
    }),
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
        symmetry: "none",
        at: {
          part: "buckle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
      },
      {
        id: "tongueTip",
        symmetry: "none",
        at: {
          part: "strap",
          align: { x: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: thickness,
      },
      {
        id: "strapLoops",
        at: {
          part: "keeper",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "wear",
        ...(room === undefined
          ? {
              at: {
                part: null,
                facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
              },
            }
          : {
              // In the middle of the waist, up its axis, which the open strap lies above.
              at: {
                part: null,
                offset: { x: east, y: scaled(-0.5, quantity("depth")) },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: -1, y: 0, z: 0 } },
              },
              depth: width,
            }),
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
