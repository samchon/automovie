import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_CUFF } from "./BOXING_GLOVE_CUFF";

/**
 * A glove lying on its palm, the fist toward `+Z` and the cuff back along
 * `-Z`.
 */
export function declareBoxingGlove(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBoxingGlove.Dimension,
    { weight: AutoMovieArchetypeBoxingGlove.Weight }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBoxingGlove.Affordance,
  AutoMovieArchetypeBoxingGlove.Dimension
> {
  const { length, height, width, cuff, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBoxingGlove.Dimension, number>
  >;
  const along = { x: 1, y: 0, z: 0 };
  return {
    id,
    name: `boxing glove ${dimensions.choices.weight}`,
    dimensions,
    parts: [
      {
        id: "fist",
        color: "#b3262d",
        shape: { type: "box", width, height, depth: length },
      },
      {
        id: "cuff",
        color: "#b3262d",
        shape: {
          type: "box",
          width: width * BOXING_GLOVE_CUFF,
          height: height * BOXING_GLOVE_CUFF,
          depth: cuff,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "fist", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "fist", align: { y: "min", z: "min" } },
        child: { part: "cuff", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: "fist", facing: { out: { x: 0, y: 0, z: -1 }, along } },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "fist",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width,
        depth: height,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
