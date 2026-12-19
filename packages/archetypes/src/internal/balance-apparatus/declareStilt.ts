import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { TWICE } from "../model-laws/TWICE";
import { STILT_PLATFORM } from "./STILT_PLATFORM";
import { STILT_POLE } from "./STILT_POLE";

/** A foot platform on an upright pole that stands on its tip. */
export function declareStilt(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStilt.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const { height, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStilt.Dimension, number>
  >;
  const tip: number = AutoMovieCoreModelCompiler.derive(TWICE, {
    a: STILT_POLE,
  });
  return {
    id,
    name: "stilt",
    dimensions,
    parts: [
      {
        id: "pole",
        color: "#8a6a44",
        shape: {
          type: "strut",
          radius: STILT_POLE,
          from: { part: null },
          to: { part: "platform", align: { y: "min" } },
        },
      },
      {
        id: "platform",
        color: "#5b4a3a",
        shape: {
          type: "box",
          width: 0.1,
          height: STILT_PLATFORM,
          depth: length,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "foot",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width: 0.1,
        depth: length,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null },
        width: tip,
        depth: tip,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
