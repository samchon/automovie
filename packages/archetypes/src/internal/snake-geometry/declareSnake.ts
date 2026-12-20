import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { SNAKE_BANDS } from "./SNAKE_BANDS";
import { SNAKE_UNITS } from "./SNAKE_UNITS";
import { SNAKE_SEGMENTS } from "./SNAKE_SEGMENTS";

/**
 * A straight snake on the floor: a ball head and a chain of round links, each
 * on a hinge at its joint with the link ahead. A ball covers each joint.
 */
export function declareSnake(
  params: AutoMovieArchetypeSnake.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnake.Affordance,
  AutoMovieArchetypeSnake.Dimension
> {
  const length = { dimension: "length" } as const;
  const step = { operator: "/", left: length, right: SNAKE_SEGMENTS } as const;
  const { radii } = params;
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeSnake.Dimension>[] = [
    {
      id: "head",
      color: SCALES,
      shape: {
        type: "sphere",
        radius: params.headRadius,
      },
    },
  ];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeSnake.Dimension>[] = [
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
        radius: 0.5 * (from + to),
        from: {
          part: null,
          offset: { y: from, z: { operator: "*", left: -i, right: step } },
        },
        to: {
          part: null,
          offset: { y: to, z: { operator: "*", left: -(i + 1), right: step } },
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
    type: "model",
    location: params.location,
    id: params.id ?? "snake",
    name: "snake",
    draw: {
      family: "snake",
      seed,
      units: SNAKE_UNITS,
      bands: SNAKE_BANDS,
      fixed: { length: params.length, mass: params.mass },
      limits: {
        mass: {
          required: true, minimum: 0, maximum: null, open: "minimum",
          unit: "kg", source: "A living specimen has positive mass.",
        },
      },
    },
    parts,
    connections,
    joints,
    entity: { effectors: [] },
    physics: { mass: { dimension: "mass" }, material: "skin", acoustic: "soft" },
  };
}

/**
 * Degrees each hinge bends either way: the body behind the joint swung
 * square to either side, the widest bend one drawn link shows.
 */
const BEND: number = 90;

/** A corn snake's orange-red. */
const SCALES: string = "#c4643e";
