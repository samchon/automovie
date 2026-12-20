import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_FOOTPRINT } from "./EXERCISE_BIKE_FOOTPRINT";

/**
 * A frame on a floor base with a saddle, a handlebar and a crank that carries
 * two opposite pedals.
 */
export function declareExerciseBike(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeExerciseBike.Dimension>,
  params: AutoMovieArchetypeExerciseBike.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  type Dimension = AutoMovieArchetypeExerciseBike.Dimension;
  type Id = AutoMovieArchetypeExerciseBike.Affordance;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Id>, Dimension>;
  type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Id>, Dimension>;
  const saddleHeight = { dimension: "saddleHeight" } as const;
  const handlebarHeight = { dimension: "handlebarHeight" } as const;
  const handlebarWidth = { dimension: "handlebarWidth" } as const;
  const saddleWidth = { dimension: "saddleWidth" } as const;
  const crank = { dimension: "crank" } as const;
  const bracket = { dimension: "bracket" } as const;
  const reach = { dimension: "reach" } as const;
  const setback = { dimension: "setback" } as const;
  const stance = { dimension: "stance" } as const;
  const grip = { dimension: "grip" } as const;
  const hand = { dimension: "hand" } as const;
  const pedalWidth = { dimension: "pedalWidth" } as const;
  const pedalDepth = { dimension: "pedalDepth" } as const;
  const pedalThickness = { dimension: "pedalThickness" } as const;
  const saddleDepth = { dimension: "saddleDepth" } as const;
  const saddleThickness = { dimension: "saddleThickness" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const tube = { dimension: "tube" } as const;
  const crankRadius = { dimension: "crankRadius" } as const;
  const mass = { dimension: "mass" } as const;
  const steel = "#55595f";
  const bars = { y: handlebarHeight, z: reach };
  const aft = { operator: "*", left: -1, right: setback } as const;
  const upright = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  const sides = [
    { side: "left", pedal: "leftPedal", grip: "leftGrip", sign: 1, end: "max" },
    {
      side: "right",
      pedal: "rightPedal",
      grip: "rightGrip",
      sign: -1,
      end: "min",
    },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "exerciseBike",
    name: "exercise bike",
    draw,
    parts: [
      {
        id: "base",
        color: "#2c2f33",
        shape: {
          type: "box",
          width: EXERCISE_BIKE_FOOTPRINT.width,
          height: baseHeight,
          depth: EXERCISE_BIKE_FOOTPRINT.length,
        },
      },
      {
        id: "seatPost",
        color: steel,
        shape: {
          type: "strut",
          radius: tube,
          from: {
            part: "base",
            align: { y: "max" },
            offset: { z: aft },
          },
          to: { part: "saddle", align: { y: "min" } },
        },
      },
      {
        id: "stem",
        color: steel,
        shape: {
          type: "strut",
          radius: tube,
          from: {
            part: "base",
            align: { y: "max" },
            offset: { z: reach },
          },
          to: { part: "handlebar" },
        },
      },
      {
        id: "downTube",
        color: steel,
        shape: {
          type: "strut",
          radius: tube,
          from: { part: null, offset: { y: bracket } },
          to: {
            part: null,
            offset: { y: bracket, z: reach },
          },
        },
      },
      {
        id: "saddle",
        color: "#22262b",
        shape: {
          type: "box",
          width: saddleWidth,
          height: saddleThickness,
          depth: saddleDepth,
        },
      },
      {
        id: "handlebar",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: grip },
          from: {
            part: null,
            offset: { x: { operator: "*", left: -0.5, right: handlebarWidth }, ...bars },
          },
          to: {
            part: null,
            offset: { x: { operator: "*", left: 0.5, right: handlebarWidth }, ...bars },
          },
        },
      },
      {
        id: "axle", color: steel,
        shape: {
          type: "strut", radius: crankRadius,
          from: { part: null, offset: { x: { operator: "*", left: -0.5, right: stance }, y: bracket } },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: stance }, y: bracket } },
        },
      },
      ...sides.flatMap(({ side, sign }): Part[] => [
        {
          id: `crank-${side}`,
          color: "#8a8d91",
          shape: {
            type: "strut",
            radius: crankRadius,
            from: {
              part: null,
              offset: {
                x: { operator: "*", left: sign * 0.5, right: stance },
                y: bracket,
              },
            },
            to: {
              part: null,
              offset: {
                x: { operator: "*", left: sign * 0.5, right: stance },
                y: { operator: "+", left: bracket, right: { operator: "*", left: sign, right: crank } },
              },
            },
          },
        },
        {
          id: `pedal-${side}`,
          color: "#22262b",
          shape: {
            type: "box",
            width: pedalWidth,
            height: pedalThickness,
            depth: pedalDepth,
          },
        },
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: {
          part: null,
          offset: { y: saddleHeight, z: aft },
        },
        child: { part: "saddle", align: { y: "max" } },
      },
      ...sides.map(({ side, sign }) => ({
        parent: { part: `crank-${side}`, axes: "model" as const, align: { y: "max" } as const, turn: {} },
        child: {
          part: `pedal-${side}`,
          align: { x: sign === 1 ? "min" : "max", y: "max" } as const,
        },
      })),
    ],
    joints: [
      {
        id: "crank",
        kind: "crank",
        at: {
          part: null,
          offset: { x: { operator: "*", left: 0.5, right: stance }, y: bracket },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: crank,
        carries: ["axle", "crank-left", "crank-right"],
      },
      ...sides.map(({ side }): Joint => ({
        id: `${side}Spindle`,
        kind: "crank",
        at: {
          part: `pedal-${side}`, align: { y: "max" }, axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rides: "crank",
        follows: { type: "ratio", id: "crank", ratio: -1 },
        carries: [],
      })),
      ...sides.map(
        ({
          side,
          pedal,
        }): Joint => ({
          id: pedal,
          kind: "pedal",
          at: { part: `pedal-${side}`, align: { y: "max" } },
          width: pedalWidth,
          depth: pedalDepth,
          carries: [`pedal-${side}`],
          rides: `${side}Spindle`,
        }),
      ),
    ],
    sites: [
      {
        id: "saddle",
        kind: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: saddleDepth,
        width: saddleWidth,
        astride: true,
        // The rider's feet rest on the two pedals the crank carries.
        footrests: { left: "leftPedal", right: "rightPedal" },
      },
      ...sides.map(
        ({
          grip: site,
          sign,
          end,
        }): Site => ({
          id: site,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "handlebar",
            axes: "model",
            align: { y: end },
            offset: { x: { operator: "*", left: -sign * 0.5, right: hand } },
            facing: upright,
          },
          grip: "power",
          aperture: grip,
          length: hand,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
