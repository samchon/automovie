import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";

/** Two level bars side by side, each on two uprights. */
export function declareParallelBars(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeParallelBars.Dimension>,
  params: AutoMovieArchetypeParallelBars.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeParallelBars.Affordance,
  AutoMovieArchetypeParallelBars.Dimension
> {
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const rise = { dimension: "rise" } as const;
  const spacing = { dimension: "spacing" } as const;
  const mass = { dimension: "mass" } as const;
  const posts = { dimension: "posts" } as const;
  const upright = { dimension: "upright" } as const;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeParallelBars.Dimension>;
  const dips = params.kind === "dipStation";
  const sides = [
    { name: "left", bar: "barLeft", x: { operator: "*", left: 0.5, right: spacing } },
    { name: "right", bar: "barRight", x: { operator: "*", left: -0.5, right: spacing } },
  ] as const;
  const ends = [
    { name: "front", z: { operator: "*", left: 0.5, right: posts } },
    { name: "back", z: { operator: "*", left: -0.5, right: posts } },
  ] as const;
  const across = { operator: "*", left: 0.5, right: diameter } as const;
  const along = { operator: "*", left: 0.5, right: rise } as const;
  const under = { operator: "*", left: -0.5, right: rise } as const;
  return {
    type: "model", location: params.location, id: params.id ?? "parallelBars",
    name: dips ? "dip station" : "parallel bars",
    draw,
    parts: sides.flatMap(({ name, x }): Part[] => [
      {
        id: `bar-${name}`,
        color: "#c9a36b",
        shape: {
          ...(dips ? { type: "strut" as const, radius: across } :
            { type: "oval" as const, across, along, sides: 32, latitudes: 1 }),
          from: {
            part: null,
            offset: { x, y: height, z: { operator: "*", left: -0.5, right: length } },
          },
          to: { part: null, offset: { x, y: height, z: { operator: "*", left: 0.5, right: length } } },
        },
      },
      ...ends.map(
        (post): Part => ({
          id: `upright-${name}-${post.name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: upright,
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
      ...(dips ? { symmetry: "round" as const } : {}),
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
