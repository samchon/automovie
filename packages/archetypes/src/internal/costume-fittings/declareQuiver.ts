import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageQuiver } from "../../models/weapons/AutoMovieArchetypeStageQuiver";
import { HALF } from "../model-laws/HALF";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A quiver standing on its bottom at the origin, its arrows' places spread
 * evenly over the mouth.
 */
export function declareQuiver(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageQuiver.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageQuiver.Affordance,
  AutoMovieArchetypeStageQuiver.Dimension
> {
  const { length, diameter, slots, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageQuiver.Dimension, number>
  >;
  const radius: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: diameter,
  });
  return {
    id,
    name: "quiver",
    dimensions,
    parts: [
      {
        id: "tube",
        color: "#6b4a2b",
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tube", align: { y: "min" } } },
    ],
    sites: [
      { id: "socket", kind: "socket", at: { part: "tube", align: { y: "max" } } },
      ...Array.from(
        { length: slots },
        (_, index) =>
          ({
            id: `slot${index + 1}`,
            kind: "socket",
            at: {
              part: "tube",
              align: { y: "max" },
              spread: { index, count: slots, radius },
            },
          }) as const,
      ),
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "tube",
          align: { x: "min", y: "max" },
          facing: FACING_WEARER,
        },
      },
      {
        id: "strap",
        kind: "hook",
        at: { part: "tube", align: { x: "min" }, facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
