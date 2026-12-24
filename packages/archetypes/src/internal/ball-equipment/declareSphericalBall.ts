import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { BALL_BUILD_REBOUNDS } from "./BALL_BUILD_REBOUNDS";
import { BALL_BUILD_WALLS } from "./BALL_BUILD_WALLS";
import { SPHERICAL_BALL_CONTACTS } from "./SPHERICAL_BALL_CONTACTS";
import { SPHERICAL_BALL_HARD } from "./SPHERICAL_BALL_HARD";
import { SPHERICAL_BALL_HOLLOW } from "./SPHERICAL_BALL_HOLLOW";
import { declareBallSites } from "./declareBallSites";

/** A sphere resting on the floor. */
export function declareSphericalBall(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSphericalBall.IParams,
  kind: AutoMovieArchetypeSphericalBall.Kind,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSphericalBall.Affordance, Dimension> {
  const diameter = { dimension: "diameter" } as const;
  const walled: boolean = params.wall !== undefined ||
    BALL_BUILD_WALLS[kind] !== undefined;
  const rebound = BALL_BUILD_REBOUNDS[kind];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: `${kind} ball`,
    draw,
    parts: [
      {
        id: "ball",
        color: params.color ?? BALL_BUILD_COLORS[kind],
        shape: { type: "sphere", radius: scaled(0.5, quantity<Dimension>("diameter")) },
        ...(walled
          ? { hollow: quantity<Dimension>("wall") }
          : SPHERICAL_BALL_HOLLOW.includes(kind)
            ? { hollow: true as const }
            : {}),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: touching(declareBallSites(params.grip, diameter)),
    physics: {
      ...SPHERICAL_BALL_CONTACTS[kind],
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: SPHERICAL_BALL_HARD.includes(kind) ? "plastic" : "soft",
      ...(params.restitution !== undefined
        ? { restitution: params.restitution }
        : rebound === undefined
          ? {}
          : { restitution: { type: "rebound" as const, drop: rebound.drop, rise: quantity<Dimension>("rebound") } }),
      ...(params.rolling === undefined
        ? {}
        : { outcome: { rolling: params.rolling } }),
    },
  };
}

type Dimension = AutoMovieArchetypeSphericalBall.Dimension | "length";
