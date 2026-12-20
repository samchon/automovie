import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";

/** A round bar along X, level between two uprights just outside its ends. */
export function declarePullUpBar(
  draw: IAutoMovieModelDraw<AutoMovieArchetypePullUpBar.Dimension>,
  params: AutoMovieArchetypePullUpBar.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePullUpBar.Affordance,
  AutoMovieArchetypePullUpBar.Dimension
> {
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const upright = { dimension: "upright" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const uprights = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "pullUpBar",
    name: params.kind === "gym" ? "pull-up bar" : "horizontal bar",
    draw,
    parts: [
      {
        id: "bar",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: { operator: "*", left: -0.5, right: length }, y: height } },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: length }, y: height } },
        },
      },
      ...uprights.map(
        ({ name, side }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypePullUpBar.Dimension> => ({

          id: `upright-${name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: upright,
            from: { part: null, offset: { x: { operator: "*", left: side * 0.5, right: length } }, reach: { x: { operator: "*", left: side, right: upright } } },
            to: { part: null, offset: { x: { operator: "*", left: side * 0.5, right: length }, y: height }, reach: { x: { operator: "*", left: side, right: upright }, y: radius } },
          },
        }),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length,
        aperture: diameter,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
