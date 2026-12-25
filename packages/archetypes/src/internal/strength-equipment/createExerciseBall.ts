import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBall } from "../../models/gym/AutoMovieArchetypeExerciseBall";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { EXERCISE_BALL_COLORS } from "./EXERCISE_BALL_COLORS";
import { EXERCISE_BALL_UNITS } from "./EXERCISE_BALL_UNITS";
import { sitting } from "../contact-surfaces/sitting";

/** A ball resting on the floor, filled with air or solid through. */
export function createExerciseBall(
  params: AutoMovieArchetypeExerciseBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const diameter = quantity<Dimension>("diameter");
  const patch = scaled(0.5, diameter);
  const hands = [
    { id: "leftGrip", side: 1 },
    { id: "rightGrip", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "exerciseBall",
    name: params.fill === "air" ? "stability ball" : "medicine ball",
    draw: {
      family: "exerciseBall",
      units: EXERCISE_BALL_UNITS,
      seed,
      fixed: { diameter: params.diameter, mass: params.mass },
      limits: authoredLimits<Dimension>(EXERCISE_BALL_UNITS, {
        diameter: "A ball is round.",
        mass: "The ball is weighed.",
      }),
    },
    parts: [
      {
        id: "ball",
        color: params.color ?? EXERCISE_BALL_COLORS[params.fill],
        shape: { type: "sphere", radius: scaled(0.5, diameter) },
        ...(params.fill === "air" ? { hollow: true as const } : {}),
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: touching([
      { id: "grip", symmetry: "round", at: { part: "ball" }, aperture: diameter },
      // Both hands close on the whole ball, each from its own side.
      ...hands.map((
        { id, side },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<Affordance>, Dimension> => ({
        id,
        symmetry: "none",
        at: {
          part: "ball",
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: diameter,
        length: patch,
      })),
      { id: "top", at: { part: "ball", align: { y: "max" } }, width: patch, depth: patch },
      sitting({
        id: "seat",
        at: { part: "ball", align: { y: "max" }, offset: { z: scaled(0.5, patch) } },
        width: patch,
        depth: patch,
      }),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: params.material,
      ...(params.rebound === undefined
        ? {}
        : { restitution: { type: "rebound" as const, drop: params.rebound.drop, rise: params.rebound.rise } }),
    },
  };
}
type Affordance = AutoMovieArchetypeExerciseBall.Affordance;

type Dimension = AutoMovieArchetypeExerciseBall.Dimension;
