import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../gym/AutoMovieArchetypeParallelBars";
import { PARALLEL_BARS_SET } from "./PARALLEL_BARS_SET";
import { PARALLEL_BARS_UPRIGHT } from "./PARALLEL_BARS_UPRIGHT";

/** Two level bars side by side, each on two uprights. */
export function declareParallelBars(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeParallelBars.Dimension,
    { kind: AutoMovieArchetypeParallelBars.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeParallelBars.Affordance,
  AutoMovieArchetypeParallelBars.Dimension
> {
  const { height, length, spacing, diameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeParallelBars.Dimension, number>
    >;
  const dips: boolean = dimensions.choices.kind === "dipStation";
  const sides = [
    { name: "left", bar: "barLeft", x: spacing / 2 },
    { name: "right", bar: "barRight", x: -spacing / 2 },
  ] as const;
  const ends = [
    { name: "front", z: (length / 2) * PARALLEL_BARS_SET },
    { name: "back", z: -(length / 2) * PARALLEL_BARS_SET },
  ] as const;
  return {
    id,
    name: dips ? "dip station" : "parallel bars",
    dimensions,
    parts: sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
      {
        id: `bar-${name}`,
        color: "#c9a36b",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x, y: height, z: -length / 2 } },
          to: { part: null, offset: { x, y: height, z: length / 2 } },
        },
      },
      ...ends.map(
        (end): IAutoMovieModelElement => ({
          id: `upright-${name}-${end.name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: PARALLEL_BARS_UPRIGHT,
            from: { part: null, offset: { x, z: end.z } },
            to: {
              part: `bar-${name}`,
              axes: "model",
              offset: { y: -diameter / 2, z: end.z },
            },
          },
        }),
      ),
    ]),
    sites: sides.map(({ name, bar }) => ({
      id: bar,
      kind: "bar",
      symmetry: "round",
      at: {
        part: `bar-${name}`,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      length,
      aperture: diameter,
    })),
    physics: {
      mass,
      material: "composite",
      acoustic: dips ? "metal" : "wood",
    },
  };
}
