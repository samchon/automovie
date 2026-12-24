import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/** An iron ball resting on the floor. */
export function declareShot(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeShot.Dimension>,
  params: AutoMovieArchetypeShot.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  const colors = { ...SPORT_COLORS.shot, ...params.colors };
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "shot",
    name: params.kind === undefined ? "shot" : `${params.kind}'s shot`,
    draw,
    parts: [
      {
        id: "shot",
        color: colors.shot,
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shot", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "shot" },
        aperture: diameter,
      },
    ]),
    physics: { mass, material: "iron" },
  };
}
