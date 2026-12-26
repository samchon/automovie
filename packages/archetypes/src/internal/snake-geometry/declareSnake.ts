import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { ovalBody } from "../profile-loft/ovalBody";
import { SNAKE_BANDS } from "./SNAKE_BANDS";
import { SNAKE_BUILD } from "./SNAKE_BUILD";
import { SNAKE_COLORS } from "./SNAKE_COLORS";
import { SNAKE_UNITS } from "./SNAKE_UNITS";

/**
 * A straight snake on the floor: a ball head and a chain of round links, each
 * on a hinge at its joint with the link ahead. A ball covers each joint.
 */
export function declareSnake(
  params: AutoMovieArchetypeSnake.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSnake.Affordance, Dimension> {
  const { bend } = { ...SNAKE_BUILD, ...params.build };
  const colors = { ...SNAKE_COLORS, ...params.colors };
  const { radii } = params;
  const links: number = radii.length - 1;
  const step = {
    operator: "/",
    left: { dimension: "length" },
    right: links,
  } as const;
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] = [
    {
      id: "head",
      roughness: 0.8,
      color: colors.head,
      shape: {
        type: "sphere",
        radius: params.headRadius,
      },
    },
  ];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[] = [
    {
      parent: { part: null },
      child: { part: "head", align: { y: "min", z: "max" } },
    },
  ];
  const joints: IAutoMovieModelJoint<AutoMovieArchetypeSnake.Affordance>[] = [];
  for (let i: number = 0; i < links; i++) {
    const [from, to] = [radii[i]!, radii[i + 1]!];
    parts.push({
      id: `segment-${i}`,
      roughness: 0.8,
      color: colors.body,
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
      roughness: 0.8,
      color: colors.body,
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
      travel: bend,
      reverse: bend,
      carries: [`segment-${i}`, `joint-${i}`],
    });
  }
  const { detail } = params;
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeSnake.Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "snake",
    name: "snake",
    draw: {
      family: "snake",
      seed,
      units: SNAKE_UNITS,
      choices: {
        sizes: specimenChoice<Dimension>(params.sizes, SNAKE_BANDS, SNAKE_UNITS),
      },
      fixed: { length: params.length, mass: params.mass },
      limits: {
        mass: authoredLimit<Dimension>(
          "kg",
          "A living specimen has positive mass.",
        ),
      },
    },
    parts,
    connections,
    fits: [
      { parts: ["head", "segment-0"], depth: 2 * params.headRadius },
      ...Array.from({ length: Math.max(0, links - 1) }, (_, index) => {
        const i: number = index + 1;
        return {
          parts: [`joint-${i}`, `segment-${i - 1}`, `segment-${i}`],
          depth: radii[i]!,
        };
      }),
    ],
    joints,
    physics: { mass: { dimension: "mass" }, material: "skin", acoustic: "soft" },
  };
  if (detail !== "high") return model;
  const radius = params.headRadius;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [{ part: "head", form: ovalBody<Dimension>(radius, radius, radius) }],
  });
}

type Dimension = AutoMovieArchetypeSnake.Dimension;
