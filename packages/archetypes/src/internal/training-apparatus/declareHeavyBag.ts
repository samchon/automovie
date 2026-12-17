import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../gym/AutoMovieArchetypeHeavyBag";

/** A cylinder hanging down from its hook at the origin. */
export function declareHeavyBag(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHeavyBag.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHeavyBag.Affordance,
  AutoMovieArchetypeHeavyBag.Dimension
> {
  const { height, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHeavyBag.Dimension, number>
  >;
  return {
    id,
    name: "heavy bag",
    dimensions,
    parts: [
      {
        id: "bag",
        color: "#2b2b2e",
        shape: { type: "cylinder", radius: diameter / 2, height },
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
          offset: { z: diameter / 2 },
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
