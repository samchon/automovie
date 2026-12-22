import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Affordance = AutoMovieArchetypeAccessoryWearable.Affordance;

/**
 * A belt lying flat along X on Y zero, the buckle at its `+X` end and the
 * tapered tongue toward `-X`.
 */
export function createBelt(
  params: AutoMovieArchetypeAccessoryWearable.IBeltParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = wornSize("length");
  const width = wornSize("width");
  const buckleWidth = wornSize("buckleWidth");
  const thickness = wornSize("thickness");
  const east = wornScale(0.5, length);
  const west = wornScale(-0.5, length);
  const half = wornScale(0.5, width);
  const narrow = wornScale(0.25, width);
  const tongueStart = wornSub(west, wornScale(-1, width));
  const strap = (
    x: WornAmount<Dimension>,
    reach: WornAmount<Dimension>,
  ) => [
    { x, y: 0, z: wornScale(-1, reach) },
    { x, y: 0, z: reach },
    { x, y: thickness, z: reach },
    { x, y: thickness, z: wornScale(-1, reach) },
  ];
  const buckleHalf = wornScale(0.5, buckleWidth);
  const buckleInner = wornSub(buckleHalf, thickness);
  const buckleOuter = [
    { x: wornScale(-1, buckleHalf), y: wornScale(-1, buckleHalf) },
    { x: buckleHalf, y: wornScale(-1, buckleHalf) },
    { x: buckleHalf, y: buckleHalf },
    { x: wornScale(-1, buckleHalf), y: buckleHalf },
  ] as const;
  const buckleHole = [
    { x: wornScale(-1, buckleInner), y: wornScale(-1, buckleInner) },
    { x: buckleInner, y: wornScale(-1, buckleInner) },
    { x: buckleInner, y: buckleInner },
    { x: wornScale(-1, buckleInner), y: buckleInner },
  ] as const;
  const loopX = wornSub(east, buckleWidth);
  return {
    type: "model",
    location,
    id: id ?? "belt",
    name: "belt",
    draw: {
      family: "accessoryWearable",
      units: ACCESSORY_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "belt", options: ACCESSORY_LIMITS } },
      constraints: [
        {
          terms: { length: 1, width: -2, buckleWidth: -2 },
          minimum: 0,
          reason: "A strap runs between the tongue and the buckle.",
        },
        {
          terms: { buckleWidth: 1, width: -1 },
          minimum: 0,
          reason: "The buckle spans the strap.",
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
        shape: { type: "loft", outer: [strap(tongueStart, half), strap(east, half)] },
        color: "#3a2a1e",
        surface: "leather",
      },
      {
        id: "tongue",
        shape: { type: "loft", outer: [strap(west, narrow), strap(tongueStart, half)] },
        color: "#3a2a1e",
        surface: "leather",
      },
      {
        id: "buckle",
        shape: {
          type: "extrusion",
          outer: buckleOuter,
          holes: [buckleHole],
          depth: thickness,
        },
        color: "#c9ccd0",
        surface: "steel",
      },
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: wornScale(0.5, thickness),
          from: { part: null, offset: { x: east, y: wornScale(1.5, thickness) } },
          to: {
            part: null,
            offset: {
              x: wornSub(east, buckleHalf),
              y: wornScale(1.5, thickness),
            },
          },
        },
        color: "#c9ccd0",
        surface: "steel",
      },
      {
        id: "loop",
        shape: {
          type: "extrusion",
          outer: [
            { x: wornScale(-1, half), y: 0 },
            { x: half, y: 0 },
            { x: half, y: wornScale(3, thickness) },
            { x: wornScale(-1, half), y: wornScale(3, thickness) },
          ],
          holes: [
            [
              { x: wornScale(-1, wornSub(half, thickness)), y: thickness },
              { x: wornSub(half, thickness), y: thickness },
              { x: wornSub(half, thickness), y: wornScale(2, thickness) },
              { x: wornScale(-1, wornSub(half, thickness)), y: wornScale(2, thickness) },
            ],
          ],
          depth: wornScale(2, thickness),
        },
        color: "#3a2a1e",
        surface: "leather",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: east, y: thickness }, turn: { x: 90 } },
        child: { part: "buckle" },
      },
      {
        parent: { part: null, offset: { x: loopX }, turn: { y: 90 } },
        child: { part: "loop" },
      },
    ],
    sites: [
      {
        id: "buckle",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "buckle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
        length: buckleWidth,
      },
      {
        id: "pin",
        kind: "socket",
        at: {
          part: null,
          offset: { x: wornSub(east, buckleHalf), y: wornScale(1.5, thickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "tongueTip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { x: west, y: wornScale(0.5, thickness) },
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
          offset: { x: loopX, y: wornScale(1.5, thickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "waistWear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: thickness },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: wornSize("mass"), material: "leather", acoustic: "soft" },
  };
}
