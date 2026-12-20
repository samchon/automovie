import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";

/** A disc lying flat on the floor, its centre thickness throughout. */
export function declareDiscus(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeDiscus.Dimension>,
  params: AutoMovieArchetypeDiscus.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiscus.Affordance,
  AutoMovieArchetypeDiscus.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const ledge = ({ operator: "*", left: diameter, right: 0.25 } as const);
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "discus",
    name: `${(params.kind)}'s discus`,
    draw,
    parts: [
      {
        id: "disc",
        color: "#8a8d91",
        shape: { type: "cylinder", radius, height: thickness },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "disc", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "disc" },
        grip: "hook",
        aperture: thickness,
      },
      {
        id: "rim",
        kind: "ledge",
        at: { part: "disc", align: { y: "max", z: "max" } },
        length: ledge,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
