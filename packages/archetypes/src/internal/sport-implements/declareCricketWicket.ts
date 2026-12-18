import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";

/**
 * Three stumps across X about the origin, 9 in over their outer edges, with two
 * bails on their tops.
 */
export function declareCricketWicket(
  dimensions: IAutoMovieModelDimensions<"diameter">,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketWicket.Affordance,
  "diameter"
> {
  const { diameter } = dimensions.values as Readonly<
    Record<"diameter", number>
  >;
  const height: number = 0.7112;
  // The outer stumps' places, to either side of the middle one.
  const offset = (side: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: side * (0.2286 / 2) },
          { factor: side * -0.5, powers: { diameter: 1 } },
        ],
      },
      { diameter },
    );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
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
    x: number,
  ): IAutoMovieModelAnchor => ({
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
    id,
    name: "cricket wicket",
    dimensions,
    parts: [
      ...stumps.map(
        ({ name, x }): IAutoMovieModelElement => ({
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
        ({ name, sign, from, to }): IAutoMovieModelElement[] => [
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
        }): IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: name },
        }),
      ),
      ...bails.map(
        ({
          name,
        }): IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: name },
        }),
      ),
    ],
    // Assembly mass is provisional for staging because Law 8 gives no weight.
    physics: { mass: 1.5, material: "wood" },
  };
}
