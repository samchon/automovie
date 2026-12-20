import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";

/** A long rod along X with a grip for each hand, mirrored about its middle. */
export function declareBalancePole(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBalancePole.Dimension>,
  params: Pick<AutoMovieArchetypeBalancePole.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const grip = { dimension: "grip" } as const;
  const mass = { dimension: "mass" } as const;
  const hand = { dimension: "hand" } as const;
  const hands = [
    { id: "leftGrip", x: { operator: "*", left: 0.5, right: grip } },
    { id: "rightGrip", x: { operator: "*", left: -0.5, right: grip } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "balancePole",
    name: "balancing pole",
    draw,
    parts: [
      {
        id: "pole",
        color: "#a07a4c",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: diameter },
          from: { part: null, offset: { x: { operator: "*", left: -0.5, right: length } } },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: length } } },
        },
      },
    ],
    sites: hands.map((hold) => ({
      id: hold.id,
      kind: "handle",
      symmetry: "round",
      at: {
        part: "pole",
        axes: "model",
        offset: { x: hold.x },
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      length: hand,
      aperture: diameter,
    })),
    physics: { mass, material: "wood" },
  };
}
