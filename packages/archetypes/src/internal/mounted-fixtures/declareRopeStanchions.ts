import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRopeStanchions } from "../../architecture/structure/AutoMovieArchetypeRopeStanchions";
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
  const sides = [
    { id: "leftPost", x: length / 2 },
    { id: "rightPost", x: -length / 2 },
  ] as const;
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
            radius: base / 2,
            height: ROPE_STANCHIONS_BASE_THICKNESS,
          },
        },
        {
          id: `${side}-post`,
          color: "#c9a845",
          shape: {
            type: "cylinder",
            radius: post / 2,
            height: height - ROPE_STANCHIONS_BASE_THICKNESS,
          },
        },
      ]),
      {
        id: "rope",
        color: "#8a1c2b",
        shape: {
          type: "strut",
          radius: ropeDiameter / 2,
          from: {
            part: "rightPost-post",
            align: { x: "max", y: "max" },
            offset: { y: -ropeDiameter / 2 },
          },
          to: {
            part: "leftPost-post",
            align: { x: "min", y: "max" },
            offset: { y: -ropeDiameter / 2 },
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
            offset: { y: height / 2 },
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
        length: length - post,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
