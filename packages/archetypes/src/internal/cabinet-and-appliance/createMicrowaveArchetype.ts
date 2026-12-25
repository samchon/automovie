import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { ApplianceDimension } from "./ApplianceDimension";
import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { MICROWAVE_BUILD } from "./MICROWAVE_BUILD";
import { MICROWAVE_COLORS } from "./MICROWAVE_COLORS";
import { drawAppliance } from "./drawAppliance";

/**
 * A countertop microwave with a cavity floor, a top support, a left-hinged door
 * with a bar to pull it by, and a panel of keys.
 */
export function createMicrowaveArchetype(
  params: AutoMovieArchetypeMicrowave.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrowave.Affordance,
  Dimension
> {
  const {
    floor,
    side,
    door,
    gap,
    swing,
    handle,
    keys: board,
  } = { ...MICROWAVE_BUILD, ...params.build };
  const colors = { ...MICROWAVE_COLORS, ...params.colors };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const cavityHeight = quantity<Dimension>("cavityHeight");
  const cavityWidth = quantity<Dimension>("cavityWidth");
  const cavityDepth = quantity<Dimension>("cavityDepth");
  // Roof, back and control panel take what floor, side, door and cavity leave.
  const roof = difference<Dimension>(difference(height, cavityHeight), floor);
  const oven = sum<Dimension>(side, cavityWidth);
  const shell = difference<Dimension>(depth, door);
  const left = scaled<Dimension>(-0.5, width);
  const right = scaled<Dimension>(0.5, width);
  const front = scaled<Dimension>(0.5, depth);
  const back = scaled<Dimension>(-0.5, depth);
  const cavityLeft = scaled<Dimension>(-0.5, cavityWidth);
  const cavityRight = scaled<Dimension>(0.5, cavityWidth);
  const cavityBack = scaled<Dimension>(-0.5, cavityDepth);
  const cavityFront = scaled<Dimension>(0.5, cavityDepth);
  const bar = (y: number, z: number): Node<IAutoMovieModelAnchor> => ({
    part: "door-leaf",
    align: { x: "max", z: "max" },
    offset: { x: -handle.inset, y, z },
  });
  const grip: number = handle.length / 2;
  const posts = [
    { id: "handle-post-lower", y: handle.radius - grip },
    { id: "handle-post-upper", y: grip - handle.radius },
  ] as const;
  // They count up from the upper left, as a telephone's do.
  const keys = Array.from({ length: board.columns * board.rows }, (_, k) => ({
    id: `key${k + 1}` as const,
    x: ((k % board.columns) - (board.columns - 1) / 2) * board.pitch,
    y: ((board.rows - 1) / 2 - Math.floor(k / board.columns)) * board.pitch,
  }));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "microwave",
    draw: drawAppliance("microwave", params, seed),
    parts: [
      {
        id: "bottom",
        shape: { type: "box", width: oven, height: floor, depth: shell },
        color: colors.body,
      },
      {
        id: "roof",
        shape: { type: "box", width: oven, height: roof, depth: shell },
        color: colors.body,
      },
      {
        id: "side",
        shape: { type: "box", width: side, height: cavityHeight, depth: shell },
        color: colors.body,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: cavityWidth,
          height: cavityHeight,
          depth: difference(shell, cavityDepth),
        },
        color: colors.body,
      },
      {
        id: "panel",
        shape: { type: "box", width: difference(width, oven), height, depth },
        color: colors.dark,
      },
      {
        id: "door-leaf",
        // Its far edge swings past the panel's side.
        shape: { type: "box", width: difference(oven, gap), height, depth: door },
        color: colors.dark,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: handle.radius,
          from: bar(-grip, handle.stand),
          to: bar(grip, handle.stand),
        },
        color: colors.metal,
      },
      ...posts.map(({ id, y }): Node<IAutoMovieModelElement> => ({
        id,
        shape: {
          type: "strut",
          radius: handle.radius,
          from: bar(y, 0),
          to: bar(y, handle.stand),
        },
        color: colors.metal,
      })),
      ...keys.map(({ id }): Node<IAutoMovieModelElement> => ({
        id: `${id}-cap`,
        shape: {
          type: "box",
          width: board.size,
          height: board.size,
          depth: board.depth,
        },
        color: colors.key,
      })),
    ],
    connections: [
      {
        parent: { part: null, offset: { x: left } },
        child: { part: "bottom", align: { x: "min", y: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "min", y: "max" } },
        child: { part: "side", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "side", align: { x: "min", y: "max" } },
        child: { part: "roof", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "side", align: { x: "max", z: "min" } },
        child: { part: "back", align: { x: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "max", y: "min", z: "min" } },
        child: { part: "panel", align: { x: "min", y: "min", z: "min" } },
      },
      {
        parent: { part: "bottom", align: { x: "min", y: "min", z: "max" } },
        child: { part: "door-leaf", align: { x: "min", y: "min", z: "min" } },
      },
      ...keys.map(({ id, x, y }) => ({
        parent: { part: "panel", align: { z: "max" as const }, offset: { x, y } },
        child: { part: `${id}-cap`, align: { z: "min" as const } },
      })),
    ],
    // Each handle post ends in the handle bar's axis.
    fits: [
      {
        parts: ["handle", ...posts.map(({ id }) => id)],
        depth: handle.radius,
      },
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        at: {
          part: "door-leaf",
          align: { x: "min", z: "max" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: swing,
        carries: ["door-leaf", "handle", ...posts.map(({ id }) => id)],
        rides: null,
      },
      ...keys.map(({ id }) => ({
        id,
        kind: "slider" as const,
        axis: PRESSED,
        label: "button",
        at: {
          part: `${id}-cap`,
          align: { z: "max" as const },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: board.travel,
        carries: [`${id}-cap`],
        rides: null,
      })),
    ],
    sites: touching([
      {
        id: "doorHandle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: handle.length,
        aperture: 2 * handle.radius,
      },
      {
        id: "floor",
        at: {
          part: "bottom",
          align: { x: "max", y: "max", z: "max" },
          offset: { x: cavityLeft, z: cavityBack },
        },
        extent: [
          { x: cavityLeft, y: 0, z: cavityBack },
          { x: cavityRight, y: 0, z: cavityBack },
          { x: cavityRight, y: 0, z: cavityFront },
          { x: cavityLeft, y: 0, z: cavityFront },
        ],
      },
      {
        id: "top",
        at: { part: null, offset: { y: height, z: front } },
        extent: [
          { x: left, y: 0, z: back },
          { x: right, y: 0, z: back },
          { x: right, y: 0, z: front },
          { x: left, y: 0, z: front },
        ],
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = ApplianceDimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
