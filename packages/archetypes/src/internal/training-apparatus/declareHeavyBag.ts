import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";

/** A cylinder hanging down from its hook at the origin. */
export function declareHeavyBag(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHeavyBag.Dimension>,
  params: Pick<AutoMovieArchetypeHeavyBag.IParams, "id" | "location">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHeavyBag.Affordance,
  AutoMovieArchetypeHeavyBag.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "heavyBag",
    name: "heavy bag",
    draw,
    parts: [
      {
        id: "bag",
        color: "#2b2b2e",
        shape: { type: "cylinder", radius, height },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "bag", align: { y: "max" } } },
    ],
    sites: [
      {
        id: "target",
        kind: "surface",
        at: {
          part: "bag",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: height,
      },
      { id: "hook", kind: "hook", at: { part: null } },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
