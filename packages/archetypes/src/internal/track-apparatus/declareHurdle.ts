import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";

/**
 * Two feet that run back from the uprights on them, and the light top bar across
 * the uprights.
 */
export function declareHurdle(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHurdle.Dimension,
    { kind: AutoMovieArchetypeHurdle.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHurdle.Affordance,
  AutoMovieArchetypeHurdle.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHurdle.Dimension, number>
  >;
  const { height, width, mass } = values;
  const post: number = AutoMovieArchetypeHurdle.POST;
  // Each upright's middle stands half its thickness inside the bar's end.
  const inset = (side: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: side * 0.5, powers: { width: 1 } },
          { factor: side * (-post / 2) },
        ],
      },
      values,
    );
  const sides = [
    { name: "left", x: inset(-1) },
    { name: "right", x: inset(1) },
  ] as const;
  return {
    id,
    name: "hurdle",
    dimensions,
    parts: [
      ...sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
        {
          id: `${name}Foot`,
          color: "#2c2f33",
          shape: {
            type: "box",
            width: post,
            height: post,
            depth: AutoMovieArchetypeHurdle.FOOT,
          },
        },
        {
          id: `${name}Upright`,
          color: "#8a8d91",
          shape: {
            type: "strut",
            radius: post / 2,
            from: { part: `${name}Foot`, align: { y: "max", z: "min" } },
            to: { part: "bar", align: { y: "min" }, offset: { x } },
          },
        },
      ]),
      {
        id: "bar",
        color: "#f2f2f2",
        density: 0.3,
        shape: {
          type: "box",
          width,
          height: AutoMovieArchetypeHurdle.BAR,
          depth: AutoMovieArchetypeHurdle.BAR_DEPTH,
        },
      },
    ],
    connections: [
      ...sides.map(
        ({ name, x }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x } },
          child: { part: `${name}Foot`, align: { y: "min", z: "min" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "bar", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: {
          part: "bar",
          align: { y: "max", z: "min" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        length: width,
      },
      {
        id: "bar",
        kind: "bar",
        symmetry: "half",
        at: { part: "bar", facing: { out: { x: 0, y: 0, z: -1 } } },
        grip: "power",
        aperture: AutoMovieArchetypeHurdle.BAR_DEPTH,
        length: width,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
