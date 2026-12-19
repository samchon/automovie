import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { BALL_BUILD_COLORS } from "./BALL_BUILD_COLORS";
import { declareBallSites } from "./declareBallSites";

/** A rubber disc lying flat on the ice. */
export function declarePuck(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePuck.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePuck.Affordance,
  AutoMovieArchetypePuck.Dimension
> {
  const { diameter, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePuck.Dimension, number>
  >;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: "puck",
    dimensions,
    parts: [
      {
        id: "ball",
        color: BALL_BUILD_COLORS.puck,
        shape: { type: "cylinder", radius, height: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: [
      ...declareBallSites(diameter, length),
      {
        id: "rim",
        kind: "surface",
        direction: "normal",
        at: {
          part: "ball",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: length,
      },
    ],
    physics: {
      mass,
      material: "rubber",
      // A puck slides flat on the ice: its ground resistance is its sliding
      // friction on ice, about 0.05 (A. Hache, The Physics of Hockey, 2002).
      outcome: { rolling: 0.05 },
    },
  };
}
