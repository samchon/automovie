import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";

/** A rubber sphere resting on the floor, carried on a palm under it. */
export function declareRhythmicBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRhythmicBall.Dimension>,
  params: AutoMovieArchetypeRhythmicBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRhythmicBall.Affordance,
  AutoMovieArchetypeRhythmicBall.Dimension
> {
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
        color: "#e84d71",
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "ball" },
        aperture: diameter,
      },
      {
        id: "palm",
        kind: "surface",
        at: {
          part: "ball",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "rubber" },
  };
}
