import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../animals/wildlife/AutoMovieArchetypeSnake";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { SNAKE_SEGMENTS } from "./SNAKE_SEGMENTS";

/**
 * A straight snake on the floor: a ball head and a chain of round links, each
 * on a hinge at its joint with the link ahead. A ball covers each joint.
 */
export function declareSnake(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeSnake.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnake.Affordance,
  AutoMovieArchetypeSnake.Dimension
> {
  const { length } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSnake.DrawnDimension, number>
  >;
  const step: number = sumArchetypeTerms([1 / SNAKE_SEGMENTS, length]);
  const radii: readonly number[] = RADII.map((share: number): number =>
    sumArchetypeTerms([share * GIRTH, length]),
  );
  const parts: IAutoMovieModelElement[] = [
    {
      id: "head",
      color: SCALES,
      shape: {
        type: "sphere",
        radius: sumArchetypeTerms([HEAD * GIRTH, length]),
      },
    },
  ];
  const connections: IAutoMovieModelConnection[] = [
    {
      parent: { part: null },
      child: { part: "head", align: { y: "min", z: "max" } },
    },
  ];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeSnake.Affordance>[] = [];
  for (let i: number = 0; i < SNAKE_SEGMENTS; i++) {
    const [from, to] = [radii[i]!, radii[i + 1]!];
    parts.push({
      id: `segment-${i}`,
      color: SCALES,
      shape: {
        type: "strut",
        radius: sumArchetypeTerms([0.5, from], [0.5, to]),
        from: {
          part: null,
          offset: { y: from, z: sumArchetypeTerms([-i, step]) },
        },
        to: {
          part: null,
          offset: { y: to, z: sumArchetypeTerms([-(i + 1), step]) },
        },
      },
    });
    if (i === 0) continue;
    const ahead = { part: `segment-${i - 1}`, align: { y: "max" } } as const;
    parts.push({
      id: `joint-${i}`,
      color: SCALES,
      // The links already weigh the tissue the ball covers.
      density: 0,
      shape: { type: "sphere", radius: from },
    });
    connections.push({ parent: ahead, child: { part: `joint-${i}` } });
    joints.push({
      id: `segment${i}`,
      kind: "hinge",
      at: {
        ...ahead,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: BEND,
      reverse: BEND,
      carries: [`segment-${i}`, `joint-${i}`],
    });
  }
  return {
    id,
    name: "snake",
    dimensions,
    parts,
    connections,
    joints,
    physics: { density: TISSUE_DENSITY, material: "skin", acoustic: "soft" },
  };
}

/**
 * The body's radius at each joint from the snout to the tail's tip, of its
 * greatest: a neck narrower than the trunk, the trunk full from 30 % of the
 * length to the vent at 85 %, and the tail tapering from there. Provisional
 * shares read off a corn snake's outline; no measurement supports them.
 */
const RADII: readonly number[] = [
  0.7,
  0.7 + 1 / 12,
  0.7 + 2 / 12,
  0.95,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  28 / 45,
  0.15,
];

/** The trunk's greatest radius over the length, provisional. */
const GIRTH: number = 0.02;

/** The head's radius over the trunk's greatest, provisional. */
const HEAD: number = 0.95;

/**
 * Degrees each hinge bends either way: the body behind the joint swung
 * square to either side, the widest bend one drawn link shows.
 */
const BEND: number = 90;

/**
 * Soft tissue's density, about water's, kilograms per cubic metre;
 * provisional.
 */
const TISSUE_DENSITY: number = 1050;

/** A corn snake's orange-red. */
const SCALES: string = "#c4643e";
