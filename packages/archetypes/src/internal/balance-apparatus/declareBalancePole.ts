import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";

/** A long rod along X with a grip for each hand, mirrored about its middle. */
export function declareBalancePole(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBalancePole.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBalancePole.Dimension, number>
  >;
  const { diameter, mass } = values;
  /** Half a drawn figure to one side, in metres. */
  const half = (
    name: "length" | "grip" | "diameter",
    factor: 0.5 | -0.5 = 0.5,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [name]: 1 } }] },
      values,
    );
  const hands = [
    { id: "leftGrip", x: half("grip") },
    { id: "rightGrip", x: half("grip", -0.5) },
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
          radius: half("diameter"),
          from: { part: null, offset: { x: half("length", -0.5) } },
          to: { part: null, offset: { x: half("length") } },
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
