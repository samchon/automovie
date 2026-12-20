import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";

/**
 * Two posts on round bases and a straight rope between their shafts, level with
 * their tops.
 */
export function declareRopeStanchions(
  params: AutoMovieArchetypeRopeStanchions.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRopeStanchions.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const post = { dimension: "post" } as const;
  const base = { dimension: "base" } as const;
  const ropeDiameter = { dimension: "ropeDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const plate = { dimension: "plate" } as const;
  const sides = [
    { id: "leftPost", x: { operator: "*", left: 0.5, right: length } as const },
    { id: "rightPost", x: { operator: "*", left: -0.5, right: length } as const },
  ] as const;
  const hang = { operator: "*", left: -0.5, right: ropeDiameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ropeAndPosts",
    name: "rope and posts",
    draw,
    parts: [
      ...sides.flatMap(({ id: side }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeObstacle.Dimension>[] => [
        {
          id: `${side}-base`,
          color: "#55595f",
          shape: {
            type: "cylinder",
            radius: { operator: "*", left: 0.5, right: base } as const,
            height: plate,
          },
        },
        {
          id: `${side}-post`,
          color: "#c9a845",
          shape: {
            type: "cylinder",
            radius: { operator: "*", left: 0.5, right: post } as const,
            height: { operator: "-", left: height, right: plate },
          },
        },
      ]),
      {
        id: "rope",
        color: "#8a1c2b",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: ropeDiameter } as const,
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
      ({ id: side, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeObstacle.Dimension>[] => [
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeRopeStanchions.Affordance>, AutoMovieArchetypeObstacle.Dimension> => ({
          id: side,
          kind: "bar",
          symmetry: "round",
          grip: "power",
          at: {
            part: `${side}-base`,
            align: { y: "min" },
            offset: { y: { operator: "*", left: 0.5, right: height } as const },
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
        length: { operator: "-", left: length, right: post },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
