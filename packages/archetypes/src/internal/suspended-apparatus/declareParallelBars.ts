import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeParallelBars.Dimension, number>
  >;
  const { height, length, diameter, mass } = values;
  const dips: boolean = dimensions.choices.kind === "dipStation";
  /** A share of one drawn figure, in metres. */
  const part = (
    name: AutoMovieArchetypeParallelBars.Dimension,
    factor: number,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [name]: 1 } }] },
      values,
    );
  const end: number = part("length", 0.5);
  const under: number = part("diameter", -0.5);
  const sides = [
    { name: "left", bar: "barLeft", x: part("spacing", 0.5) },
    { name: "right", bar: "barRight", x: part("spacing", -0.5) },
  ] as const;
  const ends = [
    { name: "front", z: part("length", 0.5 * PARALLEL_BARS_SET) },
    { name: "back", z: part("length", -0.5 * PARALLEL_BARS_SET) },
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
          radius: part("diameter", 0.5),
          from: {
            part: null,
            offset: { x, y: height, z: part("length", -0.5) },
          },
          to: { part: null, offset: { x, y: height, z: end } },
        },
      },
      ...ends.map(
        (post): IAutoMovieModelElement => ({
          id: `upright-${name}-${post.name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: PARALLEL_BARS_UPRIGHT,
            from: { part: null, offset: { x, z: post.z } },
            to: {
              part: `bar-${name}`,
              axes: "model",
              offset: { y: under, z: post.z },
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
