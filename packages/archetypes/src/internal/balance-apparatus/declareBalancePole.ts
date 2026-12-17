import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../gym/AutoMovieArchetypeBalancePole";

/** A long rod along X with a grip for each hand, mirrored about its middle. */
export function declareBalancePole(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBalancePole.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const { length, diameter, grip, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBalancePole.Dimension, number>
  >;
  const hands = [
    { id: "leftGrip", x: grip / 2 },
    { id: "rightGrip", x: -grip / 2 },
  ] as const;
  return {
    id,
    name: "balancing pole",
    dimensions,
    parts: [
      {
        id: "pole",
        color: "#a07a4c",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: -length / 2 } },
          to: { part: null, offset: { x: length / 2 } },
        },
      },
    ],
    sites: hands.map((hand) => ({
      id: hand.id,
      kind: "handle",
      symmetry: "round",
      at: {
        part: "pole",
        axes: "model",
        offset: { x: hand.x },
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      length: 0.12,
      aperture: diameter,
    })),
    physics: { mass, material: "wood" },
  };
}
