import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import { SAFE_BUILD } from "./SAFE_BUILD";
import { SAFE_COLORS } from "./SAFE_COLORS";
import { declareHollowCase } from "./declareHollowCase";

type Dimension = AutoMovieArchetypeSafe.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** Each side of the door's frame: the wall it stands before and their edge. */
const FRAME = [
  ["stile-left", "side-left", { x: "max" }],
  ["stile-right", "side-right", { x: "min" }],
  ["rail-top", "roof", { y: "max" }],
  ["rail-bottom", "bottom", { y: "min" }],
] as const;

/**
 * A steel safe with its back at model Z zero: a hollow body, a frame before it
 * and a thick door that fills the frame. The door carries a lever that throws
 * the bolts and a combination dial.
 *
 * The bolts hold the shut door until the lever has drawn them in, and the lock
 * holds the lever level until its combination has been dialled.
 */
export function declareSafe(
  params: AutoMovieArchetypeSafe.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSafe.Affordance, Dimension> {
  const build: AutoMovieArchetypeSafe.IBuild = {
    ...SAFE_BUILD,
    ...params.build,
  };
  const colors = { ...SAFE_COLORS, ...params.colors };
  const right: boolean = params.hinge === "right";
  const sign = right ? 1 : -1;
  const free: "min" | "max" = right ? "min" : "max";
  const shelves: number = params.shelves ?? 0;
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const clearHeight = quantity<Dimension>("clearHeight");
  const clearWidth = quantity<Dimension>("clearWidth");
  const door = quantity<Dimension>("door");
  const wall = quantity<Dimension>("wall");
  const hollow: Value = difference(
    difference(quantity<Dimension>("depth"), door),
    wall,
  );
  const inner: Value = difference(width, scaled(2, wall));
  const stile: Value = scaled(0.5, difference(width, clearWidth));
  const rail: Value = scaled(0.5, difference(height, clearHeight));
  const handleRadius: Value = scaled(
    0.5,
    quantity<Dimension>("handleDiameter"),
  );
  const handleStand: Value = sum(
    quantity<Dimension>("handleClearance"),
    handleRadius,
  );
  /** A place before the door, from its lower free corner. */
  const face = (y: Value, along: Value, out: Value) => ({
    part: "door",
    align: { x: free, y: "min" as const, z: "max" as const },
    offset: {
      x: scaled<Dimension>(sign, along),
      // Heights count from the floor, and the door starts over its rail.
      y: difference<Dimension>(y, rail),
      z: out,
    },
  });
  const handleHeight = quantity<Dimension>("handleHeight");
  const handleInset = quantity<Dimension>("handleInset");
  const dialHeight = quantity<Dimension>("dialHeight");
  const dialDepth = quantity<Dimension>("dialDepth");
  const plate = (
    id: string,
    size: readonly [Value, Value, Value],
    color: string = colors.body,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: { type: "box", width: size[0], height: size[1], depth: size[2] },
    color,
    surface: "steel",
  });
  const shell = declareHollowCase<Dimension>(
    { width, height, depth: sum(hollow, wall), panel: wall },
    { y: 0, z: 0 },
    { color: colors.body, surface: "steel" },
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "safe",
    name: "gun safe",
    draw,
    parts: [
      ...shell.parts,
      plate("stile-left", [stile, height, door]),
      plate("stile-right", [stile, height, door]),
      plate("rail-top", [clearWidth, rail, door]),
      plate("rail-bottom", [clearWidth, rail, door]),
      plate("door", [clearWidth, clearHeight, door], colors.door),
      {
        id: "spindle",
        shape: {
          type: "strut",
          radius: handleRadius,
          from: face(handleHeight, handleInset, 0),
          to: face(handleHeight, handleInset, handleStand),
        },
        color: colors.fittings,
        surface: "steel",
      },
      {
        id: "lever",
        shape: {
          type: "strut",
          radius: handleRadius,
          from: face(handleHeight, handleInset, handleStand),
          to: face(
            handleHeight,
            sum(handleInset, quantity<Dimension>("handleLength")),
            handleStand,
          ),
        },
        color: colors.fittings,
        surface: "steel",
      },
      {
        id: "dial",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("dialDiameter")),
          from: face(dialHeight, handleInset, 0),
          to: face(dialHeight, handleInset, dialDepth),
        },
        color: colors.fittings,
        surface: "steel",
      },
      ...(shelves > 0
        ? [
            plate("shelf", [inner, quantity<Dimension>("shelfThickness"), hollow]),
          ]
        : []),
    ],
    repeats:
      shelves > 0
        ? [
            {
              parts: ["shelf"],
              // Between the bottom and the roof, each as far over the last.
              at: { part: "bottom", align: { y: "max" } },
              course: {
                type: "line",
                along: "y",
                align: "min",
                length: difference<Dimension>(height, scaled<Dimension>(2, wall)),
                space: "evenly",
              },
              count: shelves,
              first: 1,
              sites: [
                {
                  id: "shelf",
                  outline: "face",
                  at: { part: "shelf", align: { y: "max" } },
                },
              ],
            },
          ]
        : [],
    connections: [
      ...shell.connections,
      ...FRAME.map(
        ([part, before, edge]): Node<IAutoMovieModelConnection> => ({
          parent: { part: before, align: { ...edge, z: "max" } },
          child: { part, align: { ...edge, z: "min" } },
        }),
      ),
      {
        parent: { part: "rail-bottom", align: { y: "max" } },
        child: { part: "door", align: { y: "min" } },
      },
    ],
    // The spindle ends in the lever's axis.
    fits: [{ parts: ["spindle", "lever"], depth: handleRadius }],
    joints: [
      {
        id: "door",
        kind: "hinge",
        at: {
          part: right ? "stile-left" : "stile-right",
          align: { x: free, z: "max" },
          facing: {
            out: { x: 0, y: sign, z: 0 },
            along: { x: -sign, y: 0, z: 0 },
          },
        },
        travel: quantity<Dimension>("swing"),
        carries: ["door"],
      },
      {
        // The lever goes down from level and brings the bolts in.
        id: "handle",
        kind: "hinge",
        at: {
          ...face(handleHeight, handleInset, handleStand),
          facing: {
            out: { x: 0, y: 0, z: -sign },
            along: { x: sign, y: 0, z: 0 },
          },
        },
        travel: quantity<Dimension>("handleTurn"),
        carries: ["spindle", "lever"],
      },
      {
        id: "dial",
        kind: "hinge",
        label: "knob",
        endless: true,
        at: {
          ...face(dialHeight, handleInset, dialDepth),
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["dial"],
      },
    ],
    sites: touching([
      {
        id: "inside",
        at: { part: "bottom", align: { y: "max" } },
        width: inner,
        depth: hollow,
      },
      {
        id: "top",
        at: { part: "roof", align: { y: "max" } },
        width: inner,
        depth: hollow,
      },
    ]),
    relations: [
      {
        type: "on",
        things: [
          { part: "spindle", end: "y-min" },
          { part: "dial", end: "y-min" },
        ],
        of: "door",
      },
      { type: "apart", things: ["lever", "spindle"], from: ["dial"] },
    ],
    rig: {
      channels: [releaseChannel("combination")],
      couplings: [
        shutUntilAny<Dimension>("door", [
          {
            by: "handle",
            freed: scaled(build.release, quantity<Dimension>("handleTurn")),
          },
        ]),
        shutUntilAny<Dimension>("handle", [{ by: "combination" }]),
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
