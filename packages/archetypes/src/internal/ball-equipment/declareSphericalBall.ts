import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { SPHERICAL_BALL_CONTACTS } from "./SPHERICAL_BALL_CONTACTS";
import { SPHERICAL_BALL_HARD } from "./SPHERICAL_BALL_HARD";
import { SPHERICAL_BALL_HOLLOW } from "./SPHERICAL_BALL_HOLLOW";
import { declareBallSites } from "./declareBallSites";

/** A sphere resting on the floor. */
export function declareSphericalBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSphericalBall.Dimension | "length">,
  params: AutoMovieArchetypeSphericalBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSphericalBall.Affordance,
  AutoMovieArchetypeSphericalBall.Dimension | "length"
> {
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const kind: AutoMovieArchetypeSphericalBall.Kind = (params.kind ?? "football");
  const contact = SPHERICAL_BALL_CONTACTS[kind];
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ball",
    name: `${kind} ball`,
    draw,
    parts: [
      {
        id: "ball",
        color: BALL_BUILD_COLORS[kind],
        shape: { type: "sphere", radius },
        ...(SPHERICAL_BALL_HOLLOW.includes(kind) ? { hollow: true as const } : {}),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: declareBallSites(params.grip, diameter),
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
        : { outcome: { rolling: params.rolling } }),
    },
  };
}
