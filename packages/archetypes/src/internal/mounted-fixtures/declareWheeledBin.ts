import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { declareBinShell } from "./declareBinShell";

type Dimension = AutoMovieArchetypeBin.Dimension;

const SIDES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/**
 * A two-wheeled bin: an open body under a lid hinged along its back top edge, a
 * recess at its back foot with a wheel at each end of an axle, and a handle bar
 * on two arms behind its back.
 */
export function declareWheeledBin(
  params: AutoMovieArchetypeBin.IWheelieBinParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.wheelieBin, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wall");
  const bar = quantity<Dimension>("bar");
  const handle = quantity<Dimension>("handle");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const hub = scaled(0.5, quantity<Dimension>("wheel"));
  const front = scaled(0.5, depth);
  const back = scaled(-0.5, depth);
  // The recess is a wall's thickness larger than a wheel.
  const recess = sum(quantity<Dimension>("wheel"), wall);
  const step = sum(back, recess);
  const shell = declareBinShell(
    [
      { x: back, y: height },
      { x: back, y: recess },
      { x: step, y: recess },
      { x: step, y: 0 },
      { x: front, y: 0 },
      { x: front, y: height },
    ],
    { color: colors.body },
    width,
  );
  const axleZ = sum(back, hub);
  const across = (sign: 1 | -1, inset: typeof hub) =>
    scaled(sign, difference(scaled(0.5, width), inset));
  const thin = scaled(0.5, bar);
  const barY = difference(height, thin);
  const barZ = sum(
    difference(front, quantity<Dimension>("overallDepth")),
    thin,
  );
  return {
    type: "model",
    rig: { symmetries: sidesAlike([["wheel-left", "wheel-right"]]) },
    location: params.location,
    id: params.id ?? "wheelie",
    name: "wheelie bin",
    draw,
    relations: [
      { type: "apart", things: ["handle"], from: ["body", "side-left", "side-right"] },
      { type: "on", things: ["arm-left", "arm-right"], of: "body" },
      { type: "apart", things: ["arm-left"], from: ["arm-right"] },
      { type: "apart", things: ["bracket-left"], from: ["bracket-right"] },
      // The opened lid lies back over the handle.
      { type: "apart", things: ["lid"], from: ["handle", "arm-left", "arm-right"] },
    ],
    parts: [
      ...shell.parts,
      {
        id: "lid",
        color: colors.body,
        shape: {
          type: "box",
          width,
          height: difference(quantity<Dimension>("top"), height),
          depth,
        },
      },
      {
        id: "axle",
        color: colors.wheel,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("axle")),
          from: {
            part: null,
            offset: { x: scaled(-0.5, width), y: hub, z: axleZ },
          },
          to: {
            part: null,
            offset: { x: scaled(0.5, width), y: hub, z: axleZ },
          },
        },
      },
      ...SIDES.flatMap(({ side, sign }) => [
        {
          id: `wheel-${side}`,
          color: colors.wheel,
          surface: "rubber" as const,
          shape: {
            type: "strut" as const,
            radius: hub,
            from: {
              part: null,
              offset: { x: across(sign, scaled(0, bar)), y: hub, z: axleZ },
            },
            to: {
              part: null,
              offset: {
                x: across(sign, scaled(1, wheelWidth)),
                y: hub,
                z: axleZ,
              },
            },
          },
        },
        {
          id: `bracket-${side}`,
          color: colors.body,
          shape: {
            type: "box" as const,
            width: bar,
            height: difference(recess, hub),
            depth: bar,
          },
        },
        {
          id: `arm-${side}`,
          color: colors.body,
          shape: {
            type: "strut" as const,
            radius: thin,
            from: {
              part: null,
              offset: {
                x: scaled(sign, difference(scaled(0.5, handle), thin)),
                y: barY,
                z: back,
              },
            },
            to: {
              part: null,
              offset: {
                x: scaled(sign, difference(scaled(0.5, handle), thin)),
                y: barY,
                z: barZ,
              },
            },
          },
        },
      ]),
      {
        id: "handle",
        color: colors.body,
        shape: {
          type: "strut",
          radius: thin,
          from: {
            part: null,
            offset: { x: scaled(-0.5, handle), y: barY, z: barZ },
          },
          to: {
            part: null,
            offset: { x: scaled(0.5, handle), y: barY, z: barZ },
          },
        },
      },
    ],
    connections: [
      ...shell.connections,
      {
        parent: { part: null, offset: { y: height, z: back } },
        child: { part: "lid", align: { y: "min", z: "min" } },
      },
      ...SIDES.map(({ side, sign }) => ({
        parent: {
          part: null,
          offset: {
            x: across(sign, sum(wheelWidth, bar)),
            y: hub,
            z: axleZ,
          },
        },
        child: { part: `bracket-${side}`, align: { y: "min" as const } },
      })),
    ],
    fits: [
      // The axle runs through both solid wheels and carries both brackets on its axis.
      {
        parts: ["axle", "wheel-left", "wheel-right"],
        depth: {
          operator: "max",
          left: scaled(0.5, quantity<Dimension>("axle")),
          right: scaled(0.5, wheelWidth),
        },
      },
      {
        parts: ["axle", "bracket-left", "bracket-right"],
        depth: scaled(0.5, quantity<Dimension>("axle")),
      },
      // Each handle arm ends in the handle bar's axis.
      { parts: ["handle", "arm-left", "arm-right"], depth: thin },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "lid",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("lidTravel"),
        carries: ["lid"],
        rides: null,
      },
      ...SIDES.map(({ side }) => ({
        id: `wheel-${side}` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: {
          part: null,
          offset: { y: hub, z: axleZ },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [`wheel-${side}`],
        rollingRadius: hub,
        strength: FREE_AXLE,
        rides: null,
      })),
    ],
    sites: touching([
      {
        id: "face",
        at: {
          part: null,
          offset: { y: scaled(0.5, height), z: front },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: height,
      },
      {
        id: "mouth",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: difference(width, scaled(2, wall)),
        height: difference(depth, scaled(2, wall)),
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        aperture: bar,
        length: handle,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
