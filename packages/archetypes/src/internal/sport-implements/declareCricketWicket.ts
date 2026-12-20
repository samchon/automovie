import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";

/**
 * Three stumps across X about the origin, 9 in over their outer edges, with two
 * bails on their tops.
 */
export function declareCricketWicket(
  draw: IAutoMovieModelDraw<"diameter">,
  params: AutoMovieArchetypeCricketWicket.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketWicket.Affordance,
  "diameter"
> {
  const diameter = { dimension: "diameter" } as const;
  const height: number = 0.7112;
  // The outer stumps' places, to either side of the middle one.
  const offset = (side: number) => ({ operator: "+", left: side * (0.2286 / 2), right: { operator: "*", left: diameter, right: side * -0.5 } } as const);
  const radius = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  const barrel: number = 0.054 / 2;
  const stumps = [
    { name: "leftStump", x: offset(-1) },
    { name: "middleStump", x: 0 },
    { name: "rightStump", x: offset(1) },
  ] as const;
  // A bail rests on the tops of two neighbouring stumps, midway between them.
  const bails = [
    { name: "leftBail", sign: -1, from: "leftStump", to: "middleStump" },
    { name: "rightBail", sign: 1, from: "middleStump", to: "rightStump" },
  ] as const;
  const seat = (
    from: string,
    to: string,
    x: IAutoMovieModelDeclaration.IBind<number, "diameter">,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, "diameter"> => ({
    part: from,
    align: { y: "max" },
    spread: {
      index: 0,
      count: 1,
      to: { part: to, align: { y: "max" } },
      space: "around",
    },
    offset: { x, y: 0.003 },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cricketWicket",
    name: "cricket wicket",
    draw,
    parts: [
      ...stumps.map(
        ({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "diameter"> => ({
          id: name,
          color: "#ead5ad",
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: height } },
          },
        }),
      ),
      ...bails.flatMap(
        ({ name, sign, from, to }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "diameter">[] => [
          {
            id: name,
            color: "#ead5ad",
            shape: {
              type: "strut",
              radius: 0.009,
              from: seat(from, to, -barrel),
              to: seat(from, to, barrel),
            },
          },
          {
            id: `${name}Spigot`,
            color: "#ead5ad",
            shape: {
              type: "strut",
              radius: 0.004,
              from: seat(from, to, -sign * (barrel + 0.0206)),
              to: seat(from, to, sign * (barrel + 0.035)),
            },
          },
        ],
      ),
    ],
    sites: [
      ...stumps.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance>, "diameter"> => ({
          id: name,
          kind: "socket",
          at: { part: name },
        }),
      ),
      ...bails.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance>, "diameter"> => ({
          id: name,
          kind: "socket",
          at: { part: name },
        }),
      ),
    ],
    physics: { mass: params.mass, material: "wood" },
  };
}
