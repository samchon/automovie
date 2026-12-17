import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeStartingGate } from "../../sport/field/AutoMovieArchetypeStartingGate";

type Contact = AutoMovieArchetypeStartingGate.Affordance;

/**
 * Two beams over a row of partitions, each partition between a front and a rear
 * post. Between two partitions hang two front leaves, which open together, and
 * one rear door.
 */
export function declareStartingGate(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStartingGate.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  Contact,
  AutoMovieArchetypeStartingGate.Dimension
> {
  const {
    stalls,
    depth,
    height,
    doorHeight,
    doorFoot,
    partition,
    leafThickness,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStartingGate.Dimension, number>
  >;
  const pitch: number = AutoMovieArchetypeStartingGate.PITCH;
  const travel: number = AutoMovieArchetypeStartingGate.SWING;
  const clear: number = pitch - partition;
  const white: string = "#d8d8d8";
  const red: string = "#c8102e";
  const ends = [
    { end: "front", z: 0 },
    { end: "rear", z: -depth },
  ] as const;
  const partitions = Array.from({ length: stalls + 1 }, (_, k) => ({
    name: `partition${k}`,
    k,
    x: (k - stalls / 2) * pitch,
  }));
  const bays = Array.from({ length: stalls }, (_, k) => ({
    k,
    x: (k + 0.5 - stalls / 2) * pitch,
  }));
  const leaves = bays.flatMap(
    ({ k, x }) =>
      [
        { index: 2 * k, x: x - clear / 2, hinge: "min", side: -1 },
        { index: 2 * k + 1, x: x + clear / 2, hinge: "max", side: 1 },
      ] as const,
  );
  return {
    id,
    name: `starting gate of ${stalls} stalls`,
    dimensions,
    derived: { pitch },
    parts: [
      ...ends.map(
        ({ end }): IAutoMovieModelElement => ({
          id: `beam-${end}`,
          color: white,
          shape: {
            type: "box",
            width: stalls * pitch + partition,
            height: partition,
            depth: partition,
          },
        }),
      ),
      ...partitions.flatMap(({ name, k, x }): IAutoMovieModelElement[] => [
        {
          id: name,
          color: "#2f6b3a",
          shape: {
            type: "box",
            width: partition,
            height: doorHeight,
            depth,
          },
        },
        ...ends.map(
          ({ end, z }): IAutoMovieModelElement => ({
            id: `post${k}-${end}`,
            color: white,
            shape: {
              type: "strut",
              radius: partition / 2,
              from: { part: null, offset: { x, z } },
              to: { part: null, offset: { x, y: height, z } },
            },
          }),
        ),
      ]),
      ...leaves.map(
        ({ index }): IAutoMovieModelElement => ({
          id: `leaf${index}`,
          color: red,
          shape: {
            type: "box",
            width: clear / 2,
            height: doorHeight,
            depth: leafThickness,
          },
        }),
      ),
      ...bays.map(
        ({ k }): IAutoMovieModelElement => ({
          id: `rear-leaf${k}`,
          color: red,
          shape: {
            type: "box",
            width: clear,
            height: doorHeight,
            depth: leafThickness,
          },
        }),
      ),
    ],
    connections: [
      ...ends.map(
        ({ end, z }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { y: height, z } },
          child: { part: `beam-${end}`, align: { y: "max" } },
        }),
      ),
      ...partitions.map(
        ({ name, x }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x, y: doorFoot } },
          child: { part: name, align: { y: "min", z: "max" } },
        }),
      ),
      ...leaves.map(
        ({ index, x, hinge }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x, y: doorFoot } },
          child: { part: `leaf${index}`, align: { x: hinge, y: "min" } },
        }),
      ),
      ...bays.map(
        ({ k, x }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x, y: doorFoot, z: -depth } },
          child: { part: `rear-leaf${k}`, align: { y: "min" } },
        }),
      ),
    ],
    // A positive travel turns a front leaf out toward +Z and a rear door back
    // toward -Z.
    joints: [
      ...leaves.map(
        ({ index, hinge, side }): IAutoMovieModelJoint<Contact> => ({
          id: `door${index}`,
          kind: "hinge",
          at: {
            part: `leaf${index}`,
            align: { x: hinge },
            facing: {
              out: { x: 0, y: side, z: 0 },
              along: { x: -side, y: 0, z: 0 },
            },
          },
          carries: [`leaf${index}`],
          rides: null,
          travel,
          ...(index === 0
            ? {}
            : { follows: { type: "ratio", id: "door0", ratio: 1 } }),
        }),
      ),
      ...bays.map(
        ({ k }): IAutoMovieModelJoint<Contact> => ({
          id: `rear${k}`,
          kind: "hinge",
          at: {
            part: `rear-leaf${k}`,
            align: { x: "max" },
            facing: {
              out: { x: 0, y: -1, z: 0 },
              along: { x: -1, y: 0, z: 0 },
            },
          },
          carries: [`rear-leaf${k}`],
          rides: null,
          travel,
        }),
      ),
    ],
    sites: bays.map(
      ({ k, x }): IAutoMovieModelSite<Contact> => ({
        id: `stall${k}`,
        kind: "surface",
        at: { part: null, offset: { x, z: -depth / 2 } },
        width: clear,
        depth,
      }),
    ),
    physics: { mass: mass * stalls, material: "steel" },
  };
}
