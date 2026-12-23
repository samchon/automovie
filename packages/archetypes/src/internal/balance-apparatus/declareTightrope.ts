import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";

/** A level wire along X between two posts that stand just outside its span. */
export function declareTightrope(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTightrope.Dimension>,
  params: Pick<AutoMovieArchetypeTightrope.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const height = { dimension: "height" } as const;
  const span = { dimension: "span" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const postRadius = { dimension: "postRadius" } as const;
  const overhang = { dimension: "overhang" } as const;
  const end = { operator: "*", left: 0.5, right: span } as const;
  const posts = [
    { id: "post-left", end: "max", out: postRadius },
    { id: "post-right", end: "min", out: { operator: "*", left: -1, right: postRadius } },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "tightrope",
    name: "tightrope",
    draw,
    parts: [
      {
        // @todo A real wire sags and sways under its walker. The compiler has no
        // cable that yields to a load by its tension and stiffness; one replaces
        // this straight, stiff bar.
        id: "wire",
        color: "#c8c3b8",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: diameter },
          from: {
            part: null,
            offset: { x: { operator: "*", left: -0.5, right: span }, y: height },
          },
          to: { part: null, offset: { x: end, y: height } },
        },
      },
      ...posts.map((post): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTightrope.Dimension> => {
        // A post stands one post radius outside the wire's end and rises
        // above it, from the floor.
        const head = {
          part: "wire",
          align: { y: post.end },
          axes: "model",
          offset: { x: post.out, y: overhang },
        } as const;
        return {
          id: post.id,
          color: "#6b5a46",
          shape: {
            type: "strut",
            radius: postRadius,
            from: {
              part: null,
              cast: {
                from: head,
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null } },
              },
            },
            to: head,
          },
        };
      }),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "wire",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        length: span,
        aperture: diameter,
      },
    ],
    relations: [{ type: "above", things: ["wire"] }],
    physics: { mass, material: "steel" },
  };
}
