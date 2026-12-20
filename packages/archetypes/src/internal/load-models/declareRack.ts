import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";

/** Two uprights, each with a hook toward the lifter at `-Z`. */
export function declareRack(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRack.Dimension>,
  params: AutoMovieArchetypeRack.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRack.Affordance,
  AutoMovieArchetypeRack.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const rest = { dimension: "rest" } as const;
  const mass = { dimension: "mass" } as const;
  const post = { dimension: "post" } as const;
  const hook = { dimension: "hook" } as const;
  const lip = { dimension: "lip" } as const;
  const barDiameter = { dimension: "barDiameter" } as const;
  const sides = [
    { name: "left", x: { operator: "*", left: 0.5, right: width } },
    { name: "right", x: { operator: "*", left: -0.5, right: width } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "rack",
    name: "squat rack",
    draw,
    parts: sides.flatMap(({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeRack.Dimension>[] => [
      {
        id: `upright-${name}`,
        color: "#5a5f66",
        shape: { type: "box", width: post, height, depth: post },
      },
      {
        id: `hook-${name}`,
        color: "#b8bcc2",
        shape: {
          type: "box",
          width: post,
          height: lip,
          depth: hook,
        },
      },
    ]),
    connections: sides.flatMap(({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeRack.Dimension>[] => [
      {
        parent: { part: null, offset: { x } },
        child: { part: `upright-${name}`, align: { y: "min" } },
      },
      {
        parent: {
          part: `upright-${name}`,
          align: { y: "min", z: "min" },
          offset: { y: rest },
          reach: { y: { operator: "*", left: -0.5, right: barDiameter } },
        },
        child: { part: `hook-${name}`, align: { y: "max", z: "max" } },
      },
    ]),
    sites: [
      {
        id: "rest",
        kind: "ledge",
        at: {
          part: null,
          offset: { y: rest, z: { operator: "*", left: -0.5, right: post } },
          reach: { z: { operator: "*", left: -0.5, right: hook } },
        },
        width,
        depth: hook,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
