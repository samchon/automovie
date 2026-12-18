import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageHolster } from "../../models/weapons/AutoMovieArchetypeStageHolster";
import { FACING_WEARER } from "./FACING_WEARER";

/**
 * A belt holster, the middle of its loop at the origin and its pouch in front,
 * the mouth at the ride's height.
 */
export function declareHolster(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageHolster.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageHolster.Affordance,
  AutoMovieArchetypeStageHolster.Dimension
> {
  const { ride, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageHolster.Dimension, number>
  >;
  const leather: string = "#2c2f33";
  return {
    id,
    name: "belt holster",
    dimensions,
    parts: [
      {
        id: "loop",
        color: leather,
        shape: { type: "box", width: 0.01, height: 0.06, depth: 0.06 },
      },
      {
        id: "pouch",
        color: leather,
        shape: { type: "box", width: 0.04, height: depth, depth: 0.07 },
      },
    ],
    connections: [
      {
        parent: { part: "loop", offset: { x: 0.025, y: ride } },
        child: { part: "pouch", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "socket",
        kind: "socket",
        at: { part: "pouch", align: { y: "max" } },
      },
      {
        id: "belt",
        kind: "hook",
        at: { part: "loop", facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
