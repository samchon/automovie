import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { TRACK_COLORS } from "./TRACK_COLORS";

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
  const stalls: number = params.stalls;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const doorHeight = { dimension: "doorHeight" } as const;
  const doorFoot = { dimension: "doorFoot" } as const;
  const partition = { dimension: "partition" } as const;
  const leafThickness = { dimension: "leafThickness" } as const;
  type Dimension = AutoMovieArchetypeStartingGate.Dimension;
  const pitch = quantity<Dimension>("pitch");
  const travel = quantity<Dimension>("swing");
  // A stall's clear width is its pitch less one partition.
  const clear = difference(pitch, partition);
  const leafWidth = scaled(0.5, clear);
  const beam = sum(scaled(stalls, pitch), partition);
  const fewer = stalls - 1;
  const spread = scaled(fewer, pitch);
  const more = stalls + 1;
  const middle = ({
    operator: "*",
    left: { dimension: "depth" },
    right: -0.5,
  } as const);
  const rear = ({
    operator: "*",
    left: { dimension: "depth" },
    right: -1,
  } as const);
  const post = ({
    operator: "*",
    left: { dimension: "partition" },
    right: 0.5,
  } as const);
  // A leaf's width to the left of the middle it hangs beside.
  const inward = scaled(-1, leafWidth);
  const total = { dimension: "mass" } as const;
  const colors = { ...TRACK_COLORS.startingGate, ...params.colors };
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
          at: { part: null, offset: { x: scaled(0.5, pitch) } },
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
                align: { x: "min", z: "max" },
                facing: {
                  out: { x: 0, y: -1, z: 0 },
                  along: { x: 1, y: 0, z: 0 },
                },
              },
              carries: ["leafLeft"],
              rides: null,
              travel,
            },
          ],
          couplings: [geared<AutoMovieArchetypeStartingGate.Dimension>("door", "door0")],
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
        (
          { end },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: `beam-${end}`,
          color: colors.frame,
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
        color: colors.partition,
        shape: {
          type: "box",
          width: partition,
          height: doorHeight,
          depth,
        },
      },
      ...ends.map(
        (
          { end, z },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: `post-${end}`,
          color: colors.frame,
          shape: {
            type: "strut",
            radius: post,
            from: { part: null, offset: { z } },
            to: { part: null, offset: { y: height, z } },
          },
        }),
      ),
      ...repeatedLeaves.map(
        (
          { part },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeStartingGate.Dimension> => ({
          id: part,
          color: colors.door,
          shape: frontLeafShape,
        }),
      ),
      { id: "leafLeft0", color: colors.door, shape: frontLeafShape },
      {
        id: "rear-leaf",
        color: colors.door,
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
              align: { x: "max", z: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: -1, y: 0, z: 0 },
              },
            },
            carries: ["leafRight"],
            rides: null,
            travel,
          },
        ],
        couplings: [geared<AutoMovieArchetypeStartingGate.Dimension>("door", "door0")],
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
              align: { x: "max", z: "min" },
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
        sites: touching([
          {
            id: "stall",
            at: { part: null, offset: { z: middle } },
            width: clear,
            depth,
          },
        ]),
      },
    ],
    connections: [
      ...ends.map(
        (
          { end, z },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStartingGate.Dimension> => ({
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
        (
          { part, hinge, x },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeStartingGate.Dimension> => ({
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
    fits: [
      { parts: ["beam-front", "post-front"], depth: partition },
      { parts: ["beam-rear", "post-rear"], depth: partition },
      { parts: ["partition", "post-front", "post-rear"], depth: post },
    ],
    // A positive travel turns a front leaf out toward +Z and a rear door back
    // toward -Z. Each hinge lies on the face the leaf opens to, so that an open
    // leaf stands beside its post and not in it.
    joints: [
      {
        id: "door0",
        kind: "hinge",
        at: {
          part: "leafLeft0",
          align: { x: "min", z: "max" },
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
    // One leaf, one rear door and one partition stand for the row.
    relations: [
      { type: "apart", things: ["leafLeft0"], from: ["post-front-0"] },
      { type: "apart", things: ["rear-leaf0"], from: ["post-rear-1"] },
      { type: "apart", things: ["partition-0"], from: ["beam-front", "beam-rear"] },
    ],
    physics: { mass: total, material: "steel" },
  };
}

type Contact = AutoMovieArchetypeStartingGate.Affordance;
