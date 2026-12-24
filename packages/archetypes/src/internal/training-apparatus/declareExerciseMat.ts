import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { EXERCISE_MAT_LOOKS } from "./EXERCISE_MAT_LOOKS";

/** What a mat of no kind is called, and its colour where the author states none. */
const OWN = { name: "exercise mat", color: "#2c2f33" } as const;

/** A foam mat lying flat on the floor, its length along Z, or rolled up along X. */
export function declareExerciseMat(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeExerciseMat.Dimension>,
  params: AutoMovieArchetypeExerciseMat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseMat.Affordance,
  AutoMovieArchetypeExerciseMat.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const roll = quantity<AutoMovieArchetypeExerciseMat.Dimension>("roll");
  const { kind, size, rolled, squeeze } = params;
  const look = kind === undefined ? OWN : EXERCISE_MAT_LOOKS[kind];
  const round = {
    outer: scaled(0.5, roll),
    ...(rolled?.core === undefined
      ? {}
      : { inner: scaled(0.5, quantity<AutoMovieArchetypeExerciseMat.Dimension>("core")) }),
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "exerciseMat",
    name: size === undefined ? look.name : `${look.name} ${size}`,
    draw,
    parts: [
      {
        id: "mat",
        color: params.color ?? look.color,
        shape: rolled === undefined
          ? { type: "box", width, height: thickness, depth: length }
          : {
              type: "tube",
              stations: [
                { y: 0, ...round },
                { y: width, ...round },
              ],
            },
        ...(squeeze === undefined ? {} : { yields: squeeze }),
      },
    ],
    connections: [
      rolled === undefined
        ? {
            parent: { part: null },
            child: { part: "mat", align: { y: "min" } },
          }
        : {
            parent: {
              part: null,
              offset: { y: scaled(0.5, roll) },
              turn: { z: -90 },
            },
            child: { part: "mat", align: { y: "center" } },
          },
    ],
    sites: touching(
      rolled !== undefined
        ? [
            {
              id: "roll",
              symmetry: "round",
              at: { part: null, offset: { y: scaled(0.5, roll) } },
              grip: "power",
              aperture: roll,
              length: width,
            },
          ]
        : [
            {
              id: "top",
              at: { part: "mat", align: { y: "max" } },
              width,
              depth: length,
            },
          ],
    ),
    physics: { mass, material: "foam" },
  };
}
