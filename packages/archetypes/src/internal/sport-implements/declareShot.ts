import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { touching } from "../contact-surfaces/touching";

/** An iron ball resting on the floor. */
export function declareShot(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeShot.Dimension>,
  params: AutoMovieArchetypeShot.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "shot",
    name: `${(params.kind)}'s shot`,
    draw,
    parts: [
      {
        id: "shot",
        color: "#4a4d52",
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shot", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "shot" },
        grip: "power",
        aperture: diameter,
      },
    ]),
    physics: { mass, material: "iron" },
  };
}
