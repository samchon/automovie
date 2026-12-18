import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { SPHERICAL_BALL_CONTACTS } from "./SPHERICAL_BALL_CONTACTS";
import { SPHERICAL_BALL_HARD } from "./SPHERICAL_BALL_HARD";
import { declareBallSites } from "./declareBallSites";

/** A sphere resting on the floor. */
export function declareSphericalBall(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSphericalBall.Dimension,
    { kind: AutoMovieArchetypeSphericalBall.Kind }
  >,
  params: AutoMovieArchetypeSphericalBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension
> {
  const { diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSphericalBall.Dimension, number>
  >;
  const kind: AutoMovieArchetypeSphericalBall.Kind = dimensions.choices.kind;
  const contact = SPHERICAL_BALL_CONTACTS[kind];
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id: params.id,
    name: `${kind} ball`,
    dimensions,
    parts: [
      {
        id: "ball",
        color: BALL_BUILD_COLORS[kind],
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: declareBallSites(diameter, diameter),
    physics: {
      ...contact,
      mass,
      material: "composite",
      acoustic: SPHERICAL_BALL_HARD.includes(kind) ? "plastic" : "soft",
      ...(params.restitution === undefined
        ? {}
        : { restitution: params.restitution }),
      ...(params.rolling === undefined
        ? {}
        : { outcome: { ...contact?.outcome, rolling: params.rolling } }),
    },
  };
}
