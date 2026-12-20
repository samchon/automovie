import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";

/** A round body with a level handle on two horns over its top. */
export function declareKettlebell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeKettlebell.Dimension>,
  params: AutoMovieArchetypeKettlebell.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const window = { dimension: "window" } as const;
  const slim = { operator: "*", left: 0.5, right: handleDiameter } as const;
  const under = { operator: "*", left: -0.5, right: handleDiameter } as const;
  // The handle tops out at the height, and its ends lie its radius beyond the
  // window.
  const end = (side: 1 | -1) =>
    ({
      part: null,
      offset: { x: { operator: "*", left: side * 0.5, right: window }, y: height },
      reach: { x: { operator: "*", left: side, right: slim }, y: under },
    }) as const;
  return {
    type: "model", location: params.location, id: params.id ?? "kettlebell",
    name: "kettlebell",
    draw,
    parts: [
      {
        id: "body",
        color: "#ecbe23",
        shape: { type: "sphere", radius: { operator: "*", left: 0.5, right: diameter } },
      },
      {
        id: "handle",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: slim,
          from: end(-1),
          to: end(1),
        },
      },
      ...([
        { name: "left", edge: "max", side: 1 },
        { name: "right", edge: "min", side: -1 },
      ] as const).map(
        ({ name, edge, side }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeKettlebell.Dimension> => ({
          id: `horn-${name}`,
          color: "#b8bcc2",
          shape: {
            type: "strut",
            radius: slim,
            from: { part: "handle", align: { y: edge } },
            to: {
              part: "body",
              offset: { x: { operator: "*", left: side * 0.5, right: window } },
              reach: { x: { operator: "*", left: side, right: slim } },
            },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: height }, reach: { y: under } },
        grip: "power",
        aperture: handleDiameter,
        length: window,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
