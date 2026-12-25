import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { touching } from "../contact-surfaces/touching";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/** A skin of rubber round air, resting on the floor or on a palm under it. */
export function declareRhythmicBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRhythmicBall.Dimension>,
  params: AutoMovieArchetypeRhythmicBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRhythmicBall.Affordance,
  AutoMovieArchetypeRhythmicBall.Dimension
> {
  const colors = { ...TRAINING_COLORS.rhythmicBall, ...params.colors };
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "rhythmicBall",
    name: "rhythmic gymnastics ball",
    draw,
    parts: [
      {
        id: "ball",
        color: colors.ball,
        shape: { type: "sphere", radius },
        hollow: true,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "ball" },
        aperture: diameter,
      },
      {
        id: "push",
        at: {
          part: "ball",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass,
      material: "rubber",
      ...(params.rebound === undefined
        ? {}
        : { restitution: { type: "rebound" as const, drop: params.rebound.drop, rise: params.rebound.rise } }),
    },
  };
}
