import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { ANIMAL_DETAILS } from "../animal-detail/ANIMAL_DETAILS";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { profiledAnimal } from "../animal-detail/profiledAnimal";
import { countLimit } from "../authored-measures/countLimit";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { dressModel } from "../detail-forms/dressModel";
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
  const links = radii.slice(1).length;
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
        radius: scaled<Dimension>(0.5, sum(from, to)),
        from: {
          part: null,
          offset: { y: from, z: { operator: "*", left: scaled<never>(-1, i), right: step } },
        },
        to: {
          part: null,
          offset: { y: to, z: { operator: "*", left: scaled<never>(-1, i + 1), right: step } },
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
      fixed: { length: params.length, mass: params.mass, stations: radii.length },
      limits: {
        stations: countLimit<Dimension>(2, "A segment has two end radii.", MOST_COPIES),
        mass: authoredLimit<Dimension>(
          "kg",
          "A living specimen has positive mass.",
        ),
      },
    },
    parts,
    connections,
    fits: [
      { parts: ["head", "segment-0"], depth: scaled<Dimension>(2, params.headRadius) },
      ...radii.slice(2).map((_, index) => {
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
  return profiledAnimal(dressModel(model, detail, ANIMAL_DETAILS.snake), {
    name: "stations", value: radii.length, least: 2, reason: "A segment has two end radii.",
  });
}

type Dimension = AutoMovieArchetypeSnake.DrawKey;
