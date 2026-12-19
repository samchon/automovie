import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBoxingGlove.Dimension, number>
  >;
  const { length, height, width, cuff, mass } = values;
  const along = { x: 1, y: 0, z: 0 };
  const cuffed = (dimension: "width" | "height"): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [{ factor: BOXING_GLOVE_CUFF, powers: { [dimension]: 1 } }],
      },
      values,
    );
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
          width: cuffed("width"),
          height: cuffed("height"),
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
