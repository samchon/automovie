import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { SLED_BASE } from "./SLED_BASE";
import { SLED_HAND } from "./SLED_HAND";
import { SLED_POLE } from "./SLED_POLE";

/** A weighted base running from the origin along Z, with two upright poles. */
export function declareSled(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSled.Dimension,
    { model: AutoMovieArchetypeSled.Model }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSled.Affordance,
  AutoMovieArchetypeSled.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSled.Dimension, number>
  >;
  const { height, length, width, mass } = values;
  const across = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { spacing: 1 } }] },
      values,
    );
  const sides = [
    { name: "left", x: across(1 / 2) },
    { name: "right", x: across(-1 / 2) },
  ] as const;
  return {
    id,
    name: `push sled ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "base",
        color: "#2c2f33",
        density: 3,
        shape: { type: "box", width, height: SLED_BASE, depth: length },
      },
      ...sides.map(
        ({ name, x }): IAutoMovieModelElement => ({
          id: `${name}Pole`,
          color: "#8a8d91",
          shape: {
            type: "strut",
            radius: SLED_POLE / 2,
            from: {
              part: "base",
              align: { y: "max", z: "min" },
              offset: { x, z: SLED_POLE },
            },
            to: { part: null, offset: { x, y: height, z: SLED_POLE } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      ...sides.map(
        ({ name }): IAutoMovieModelSite<AutoMovieArchetypeSled.Affordance> => ({
          id: name,
          kind: "handle",
          symmetry: "round",
          at: {
            part: `${name}Pole`,
            align: { y: "max" },
            axes: "model",
            offset: { y: -SLED_HAND },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          grip: "power",
          aperture: SLED_POLE,
          length: SLED_HAND,
        }),
      ),
      {
        id: "deck",
        kind: "surface",
        at: { part: "base", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
