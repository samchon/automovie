import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { ROPE_STANCHIONS_BASE_THICKNESS } from "../street-fixtures/ROPE_STANCHIONS_BASE_THICKNESS";

/**
 * Two posts on round bases and a straight rope between their shafts, level with
 * their tops.
 */
export function declareRopeStanchions(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRopeStanchions.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  AutoMovieArchetypeRopeStanchions.Dimension
> {
  const { length, height, post, base, ropeDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeRopeStanchions.Dimension, number>
    >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { length, height, post, base, ropeDiameter },
    );
  const sides = [
    { id: "leftPost", x: law([{ factor: 0.5, powers: { length: 1 } }]) },
    { id: "rightPost", x: law([{ factor: -0.5, powers: { length: 1 } }]) },
  ] as const;
  const hang: number = law([{ factor: -0.5, powers: { ropeDiameter: 1 } }]);
  return {
    id,
    name: "rope and posts",
    dimensions,
    parts: [
      ...sides.flatMap(({ id: side }): IAutoMovieModelElement[] => [
        {
          id: `${side}-base`,
          color: "#55595f",
          shape: {
            type: "cylinder",
            radius: law([{ factor: 0.5, powers: { base: 1 } }]),
            height: ROPE_STANCHIONS_BASE_THICKNESS,
          },
        },
        {
          id: `${side}-post`,
          color: "#c9a845",
          shape: {
            type: "cylinder",
            radius: law([{ factor: 0.5, powers: { post: 1 } }]),
            height: law([
              { factor: 1, powers: { height: 1 } },
              { factor: -ROPE_STANCHIONS_BASE_THICKNESS },
            ]),
          },
        },
      ]),
      {
        id: "rope",
        color: "#8a1c2b",
        shape: {
          type: "strut",
          radius: law([{ factor: 0.5, powers: { ropeDiameter: 1 } }]),
          from: {
            part: "rightPost-post",
            align: { x: "max", y: "max" },
            offset: { y: hang },
          },
          to: {
            part: "leftPost-post",
            align: { x: "min", y: "max" },
            offset: { y: hang },
          },
        },
      },
    ],
    connections: sides.flatMap(
      ({ id: side, x }): IAutoMovieModelConnection[] => [
        {
          parent: { part: null, offset: { x } },
          child: { part: `${side}-base`, align: { y: "min", z: "min" } },
        },
        {
          parent: { part: `${side}-base`, align: { y: "max" } },
          child: { part: `${side}-post`, align: { y: "min" } },
        },
      ],
    ),
    sites: [
      ...sides.map(
        ({
          id: side,
        }): IAutoMovieModelSite<AutoMovieArchetypeRopeStanchions.Affordance> => ({
          id: side,
          kind: "bar",
          symmetry: "round",
          grip: "power",
          at: {
            part: `${side}-base`,
            align: { y: "min" },
            offset: { y: law([{ factor: 0.5, powers: { height: 1 } }]) },
            facing: {
              out: { x: 0, y: 0, z: 1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          aperture: post,
          length: height,
        }),
      ),
      {
        id: "rope",
        kind: "bar",
        symmetry: "round",
        grip: "power",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: ropeDiameter,
        length: law([
          { factor: 1, powers: { length: 1 } },
          { factor: -1, powers: { post: 1 } },
        ]),
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
