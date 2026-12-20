import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";

type Contact = AutoMovieArchetypeStartingGate.Affordance;

/**
 * Two beams over a row of partitions, each partition between a front and a rear
 * post. Between two partitions hang two front leaves, which open together, and
 * one rear door.
 */
export function declareStartingGate(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStartingGate.Dimension>,
  params: AutoMovieArchetypeStartingGate.IParams,
): IAutoMovieModelDeclaration<
  Contact,
  AutoMovieArchetypeStartingGate.Dimension
> {
  const stalls: number = params.stalls ?? AutoMovieArchetypeStartingGate.STALLS;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const doorHeight = { dimension: "doorHeight" } as const;
  const doorFoot = { dimension: "doorFoot" } as const;
  const partition = { dimension: "partition" } as const;
  const leafThickness = { dimension: "leafThickness" } as const;
  const pitch: number = AutoMovieArchetypeStartingGate.PITCH;
  const travel: number = AutoMovieArchetypeStartingGate.SWING;
  // A stall's clear width is its pitch less one partition.
  const clear = ({ operator: "+", left: pitch, right: { operator: "*", left: { dimension: "partition" }, right: -1 } } as const);
  const leafWidth = ({ operator: "+", left: pitch / 2, right: { operator: "*", left: { dimension: "partition" }, right: -0.5 } } as const);
  const beam = ({ operator: "+", left: { operator: "*", left: stalls, right: pitch }, right: { dimension: "partition" } } as const);
  const spread = ({ operator: "+", left: { operator: "*", left: stalls, right: pitch }, right: -pitch } as const);
  const fewer = ({ operator: "+", left: stalls, right: -1 } as const);
  const more = ({ operator: "+", left: stalls, right: 1 } as const);
  const middle = ({ operator: "*", left: { dimension: "depth" }, right: -0.5 } as const);
  const rear = ({ operator: "*", left: { dimension: "depth" }, right: -1 } as const);
  const post = ({ operator: "*", left: { dimension: "partition" }, right: 0.5 } as const);
  // A leaf's width to the left of the middle it hangs beside.
  const inward = ({ operator: "+", left: -pitch / 2, right: { operator: "*", left: { dimension: "partition" }, right: 0.5 } } as const);
  const total = { dimension: "mass" } as const;
  const white: string = "#d8d8d8";
  const red: string = "#c8102e";
  const frontLeafShape = {
    type: "box",
    width: leafWidth,
    height: doorHeight,
    depth: leafThickness,
  } as const;
  const ends = [
    { end: "front", z: 0 },
    { end: "rear", z: rear },
  ] as const;
  // The front leaves of a stall hang from its two partitions: the left one is
  // number 2k and the right one 2k + 1.
  const leaves = [
    { part: "leafLeft", hinge: "min", x: inward },
    { part: "leafRight", hinge: "max", x: leafWidth },
  ] as const;
  const row = {
    type: "line",
    along: "x",
    align: "center",
  } as const;
  const repeatedLeaves = leaves.filter(
    ({ part }) => part !== "leafLeft" || stalls > 1,
  );
  const leftDoorRepeat: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, AutoMovieArchetypeStartingGate.Dimension> | undefined =
    stalls > 1
      ? {
          parts: ["leafLeft"],
          course: row,
          at: { part: null, offset: { x: pitch / 2 } },
          count: fewer,
          spacing: pitch,
          first: 2,
          step: 2,
          separator: "",
          joints: [
            {
              id: "door",
              kind: "hinge",
              at: {
                part: "leafLeft",
                align: { x: "min" },
                facing: {
                  out: { x: 0, y: -1, z: 0 },
                  along: { x: 1, y: 0, z: 0 },
                },
              },
              carries: ["leafLeft"],
              rides: null,
              travel,
              follows: { type: "ratio", id: "door0", ratio: 1 },
            },
          ],
        }
      : undefined;
  const firstLeftAt: IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, AutoMovieArchetypeStartingGate.Dimension> = {
    part: null,
    ...(stalls > 1
      ? {
          spread: {
            index: 0,
            count: stalls,
            course: {
              type: "line",
              along: "x",
              align: "center",
              length: spread,
            },
          },
        }
      : {}),
    offset: { x: inward, y: doorFoot },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "startingGate",
    name: `starting gate of ${stalls} stalls`,
    draw,
    parts: [
      ...ends.map(
        ({ end }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: `beam-${end}`,
          color: white,
          shape: {
            type: "box",
            width: beam,
            height: partition,
            depth: partition,
          },
        }),
      ),
      {
        id: "partition",
        color: "#2f6b3a",
        shape: {
          type: "box",
          width: partition,
          height: doorHeight,
          depth,
        },
      },
      ...ends.map(
        ({ end, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: `post-${end}`,
          color: white,
          shape: {
            type: "strut",
            radius: post,
            from: { part: null, offset: { z } },
            to: { part: null, offset: { y: height, z } },
          },
        }),
      ),
      ...repeatedLeaves.map(
        ({ part }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: part,
          color: red,
          shape: frontLeafShape,
        }),
      ),
      { id: "leafLeft0", color: red, shape: frontLeafShape },
      {
        id: "rear-leaf",
        color: red,
        shape: {
          type: "box",
          width: clear,
          height: doorHeight,
          depth: leafThickness,
        },
      },
    ],
    // One partition and its two posts at every stall's side, the row centred.
    repeats: [
      {
        parts: ["partition", "post-front", "post-rear"],
        course: { type: "line", along: "x", align: "center" },
        count: more,
        spacing: pitch,
        first: 0,
      },
      // The leading left leaf is explicit; the rest follow the shared motion.
      ...(leftDoorRepeat === undefined ? [] : [leftDoorRepeat]),
      {
        parts: ["leafRight"],
        course: row,
        count: stalls,
        spacing: pitch,
        first: 1,
        step: 2,
        separator: "",
        joints: [
          {
            id: "door",
            kind: "hinge",
            at: {
              part: "leafRight",
              align: { x: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            carries: ["leafRight"],
            rides: null,
            travel,
            follows: { type: "ratio", id: "door0", ratio: 1 },
          },
        ],
      },
      {
        parts: ["rear-leaf"],
        course: row,
        count: stalls,
        spacing: pitch,
        first: 0,
        separator: "",
        joints: [
          {
            id: "rear",
            kind: "hinge",
            at: {
              part: "rear-leaf",
              align: { x: "max" },
              facing: {
                out: { x: 0, y: -1, z: 0 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            carries: ["rear-leaf"],
            rides: null,
            travel,
          },
        ],
        sites: [
          {
            id: "stall",
            kind: "surface",
            at: { part: null, offset: { z: middle } },
            width: clear,
            depth,
          },
        ],
      },
    ],
    connections: [
      ...ends.map(
        ({ end, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStartingGate.Dimension> => ({
          parent: { part: null, offset: { y: height, z } },
          child: { part: `beam-${end}`, align: { y: "max" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: doorFoot } },
        child: { part: "partition", align: { y: "min", z: "max" } },
      },
      // A leaf hangs a half clearance to the side of its stall's middle, a
      // rear door in the middle.
      ...repeatedLeaves.map(
        ({ part, hinge, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStartingGate.Dimension> => ({
          parent: { part: null, offset: { x, y: doorFoot } },
          child: { part, align: { x: hinge, y: "min" } },
        }),
      ),
      {
        parent: firstLeftAt,
        child: { part: "leafLeft0", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { y: doorFoot, z: rear } },
        child: { part: "rear-leaf", align: { y: "min" } },
      },
    ],
    // A positive travel turns a front leaf out toward +Z and a rear door back
    // toward -Z.
    joints: [
      {
        id: "door0",
        kind: "hinge",
        at: {
          part: "leafLeft0",
          align: { x: "min" },
          facing: {
            out: { x: 0, y: -1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        carries: ["leafLeft0"],
        rides: null,
        travel,
      },
    ],
    physics: { mass: total, material: "steel" },
  };
}
