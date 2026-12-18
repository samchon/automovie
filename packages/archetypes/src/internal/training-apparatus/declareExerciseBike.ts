import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { EXERCISE_BIKE_BRACKET } from "./EXERCISE_BIKE_BRACKET";
import { EXERCISE_BIKE_FOOTPRINT } from "./EXERCISE_BIKE_FOOTPRINT";
import { EXERCISE_BIKE_GRIP } from "./EXERCISE_BIKE_GRIP";
import { EXERCISE_BIKE_PEDAL } from "./EXERCISE_BIKE_PEDAL";
import { EXERCISE_BIKE_REACH } from "./EXERCISE_BIKE_REACH";
import { EXERCISE_BIKE_SADDLE } from "./EXERCISE_BIKE_SADDLE";
import { EXERCISE_BIKE_SETBACK } from "./EXERCISE_BIKE_SETBACK";
import { EXERCISE_BIKE_STANCE } from "./EXERCISE_BIKE_STANCE";
import { EXERCISE_BIKE_TUBE } from "./EXERCISE_BIKE_TUBE";

/**
 * A frame on a floor base with a saddle, a handlebar and a crank that carries
 * two opposite pedals.
 */
export function declareExerciseBike(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeExerciseBike.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeExerciseBike.Dimension, number>
  >;
  const { saddleHeight, handlebarHeight, saddleWidth, crank, mass } = values;
  const steel: string = "#55595f";
  const bars = { y: handlebarHeight, z: EXERCISE_BIKE_REACH };
  // A share of one dimension, and what is added to it.
  const part = (
    dimension: AutoMovieArchetypeExerciseBike.Dimension,
    factor: number,
    offset: number = 0,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [dimension]: 1 } }, { factor: offset }] },
      values,
    );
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
    id,
    name: "exercise bike",
    dimensions,
    parts: [
      {
        id: "base",
        color: "#2c2f33",
        shape: {
          type: "box",
          width: EXERCISE_BIKE_FOOTPRINT.width,
          height: 0.06,
          depth: EXERCISE_BIKE_FOOTPRINT.length,
        },
      },
      {
        id: "seatPost",
        color: steel,
        shape: {
          type: "strut",
          radius: EXERCISE_BIKE_TUBE,
          from: {
            part: "base",
            align: { y: "max" },
            offset: { z: -EXERCISE_BIKE_SETBACK },
          },
          to: { part: "saddle", align: { y: "min" } },
        },
      },
      {
        id: "stem",
        color: steel,
        shape: {
          type: "strut",
          radius: EXERCISE_BIKE_TUBE,
          from: {
            part: "base",
            align: { y: "max" },
            offset: { z: EXERCISE_BIKE_REACH },
          },
          to: { part: "handlebar" },
        },
      },
      {
        id: "downTube",
        color: steel,
        shape: {
          type: "strut",
          radius: EXERCISE_BIKE_TUBE,
          from: { part: null, offset: { y: EXERCISE_BIKE_BRACKET } },
          to: {
            part: null,
            offset: { y: EXERCISE_BIKE_BRACKET, z: EXERCISE_BIKE_REACH },
          },
        },
      },
      {
        id: "saddle",
        color: "#22262b",
        shape: {
          type: "box",
          width: saddleWidth,
          height: 0.03,
          depth: EXERCISE_BIKE_SADDLE,
        },
      },
      {
        id: "handlebar",
        color: "#1d1f22",
        shape: {
          type: "strut",
          radius: EXERCISE_BIKE_GRIP / 2,
          from: {
            part: null,
            offset: { x: part("handlebarWidth", -1 / 2), ...bars },
          },
          to: {
            part: null,
            offset: { x: part("handlebarWidth", 1 / 2), ...bars },
          },
        },
      },
      ...sides.flatMap(({ side, sign }): IAutoMovieModelElement[] => [
        {
          id: `crank-${side}`,
          color: "#8a8d91",
          shape: {
            type: "strut",
            radius: 0.01,
            from: {
              part: null,
              offset: {
                x: (sign * EXERCISE_BIKE_STANCE) / 2,
                y: EXERCISE_BIKE_BRACKET,
              },
            },
            to: {
              part: null,
              offset: {
                x: (sign * EXERCISE_BIKE_STANCE) / 2,
                y: part("crank", sign, EXERCISE_BIKE_BRACKET),
              },
            },
          },
        },
        {
          id: `pedal-${side}`,
          color: "#22262b",
          shape: {
            type: "box",
            width: EXERCISE_BIKE_PEDAL.width,
            height: 0.02,
            depth: EXERCISE_BIKE_PEDAL.depth,
          },
        },
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: {
          part: null,
          offset: { y: saddleHeight, z: -EXERCISE_BIKE_SETBACK },
        },
        child: { part: "saddle", align: { y: "max" } },
      },
      ...sides.map(({ side, sign }) => ({
        parent: { part: `crank-${side}`, align: { y: "max" } as const },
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
          offset: { x: EXERCISE_BIKE_STANCE / 2, y: EXERCISE_BIKE_BRACKET },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: crank,
        carries: ["crank-left", "crank-right"],
      },
      ...sides.map(
        ({
          side,
          pedal,
        }): IAutoMovieModelJoint<AutoMovieArchetypeExerciseBike.Affordance> => ({
          id: pedal,
          kind: "pedal",
          at: { part: `pedal-${side}`, align: { y: "max" } },
          width: EXERCISE_BIKE_PEDAL.width,
          depth: EXERCISE_BIKE_PEDAL.depth,
          carries: [`pedal-${side}`],
          rides: "crank",
        }),
      ),
    ],
    sites: [
      {
        id: "saddle",
        kind: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: EXERCISE_BIKE_SADDLE,
        width: saddleWidth,
        astride: true,
        // The rider's feet rest on the two pedals the crank carries.
        footrests: { left: "leftPedal", right: "rightPedal" },
      },
      ...sides.map(
        ({
          grip,
          sign,
          end,
        }): IAutoMovieModelSite<AutoMovieArchetypeExerciseBike.Affordance> => ({
          id: grip,
          kind: "handle",
          symmetry: "round",
          at: {
            part: "handlebar",
            axes: "model",
            align: { x: end },
            offset: { x: -sign * 0.06 },
            facing: upright,
          },
          grip: "power",
          aperture: EXERCISE_BIKE_GRIP,
          length: 0.12,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
