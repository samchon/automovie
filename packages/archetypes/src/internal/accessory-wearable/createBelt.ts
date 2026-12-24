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
import { BELT_BUCKLE } from "./BELT_BUCKLE";
import { BELT_COLORS } from "./BELT_COLORS";
import { BELT_LOOP } from "./BELT_LOOP";
import { BELT_TONGUE } from "./BELT_TONGUE";
import { beltBuckle } from "./beltBuckle";

/**
 * An open belt lying flat along X on Y zero, its buckle at the `+X` end and its
 * tongue toward `-X`.
 *
 * With a stated `waist` the channel `closed` bends the strap round it, its lower side
 * inward, until the tongue lies outside the strap in the buckle and the keeper.
 */
export function createBelt(
  params: AutoMovieArchetypeAccessoryWearable.IBeltParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessoryWearable.Affordance,
  Dimension
> {
  const {
    colors,
    waist,
    buckle: frameOf,
    loop: loopOf,
    tongue: tongueOf,
    ...authored
  } = params;
  const { bar, round: corner } = { ...BELT_BUCKLE, ...frameOf };
  const loop = { ...BELT_LOOP, ...loopOf };
  const tongue = { ...BELT_TONGUE, ...tongueOf };
  const { leather, metal } = { ...BELT_COLORS, ...colors };
  const hide = { color: leather, surface: "leather" } as const;
  const width = quantity("width");
  const buckleWidth = quantity("buckleWidth");
  const thickness = quantity("thickness");
  const half = scaled(0.5, width);
  const west = scaled(-0.5, quantity("length"));
  const frame = scaled(0.5, quantity("length"));
  const buckle = difference(frame, scaled(0.5, buckleWidth));
  // The strap ends in the middle of the buckle's bar.
  const east = sum(difference(frame, buckleWidth), scaled(0.5 * bar, thickness));
  const keeper = difference(east, scaled(loop.behind, buckleWidth));
  const side = sum(half, thickness);
  const strap = difference(east, west);
  /** Once round the waist in the middle of the strap. */
  const round = sum(scaled(Math.PI, thickness), waist ?? 0);
  const turns: Amount = { operator: "/", left: strap, right: round };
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
      // The strap is sewn round the buckle's bar, so it meets the frame it passes.
      // The middle row keeps it within the frame's hole.
      constraints: [
        {
          terms: {
            length: 1,
            width: -tongue.taper,
            buckleWidth: -1 - loop.behind,
            thickness: 0.5 * (bar - loop.width),
          },
          minimum: 0,
          reason: "A strap runs between the tongue and the keeper.",
        },
        {
          terms: { buckleWidth: 1, width: -1, thickness: -2 * bar },
          minimum: 0,
          reason: "The strap passes through the buckle's frame.",
        },
        {
          terms: { width: 1, thickness: -1 },
          minimum: 0,
          reason: "A strap is wider than it is thick.",
        },
        ...(waist === undefined
          ? []
          : [
              {
                terms: { length: 1, buckleWidth: -1 },
                minimum: waist,
                reason: "The strap goes round the waist and through its buckle.",
              },
            ]),
      ],
    },
    parts: [
      {
        id: "strap",
        shape: {
          type: "loft",
          outer: [
            across(west, scaled(0.5 * tongue.tip, width)),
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
            offset: { x: difference(frame, scaled(0.5 * bar, thickness)), y: lying },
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
    ...(waist === undefined || params.sheet !== undefined
      ? {}
      : {
          bends: [
            {
              id: "closing",
              part: "strap",
              about: { x: 0, y: 0, z: 1 },
              turn: scaled(360, turns),
              longest: { operator: "/", left: strap, right: 2 ** HALVINGS },
              halvings: HALVINGS,
              held: "last",
              // Each round lies a thickness outside the one before it.
              form: [
                {
                  at: 0,
                  bend: difference(1, {
                    operator: "*",
                    left: turns,
                    right: { operator: "/", left: scaled(2 * Math.PI, thickness), right: round },
                  }),
                },
                { at: 1, bend: 1 },
              ],
              by: { coordinate: { of: "closed" }, full: 1 },
              carries: ["keeper"],
            },
          ],
          rig: {
            channels: [
              {
                id: "closed",
                unit: "share" as const,
                range: { least: 0, most: 1 },
                rest: 0,
              },
            ],
          },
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

/** Authored fineness: thirty-two links go round a waist. */
const HALVINGS: number = 5;

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
