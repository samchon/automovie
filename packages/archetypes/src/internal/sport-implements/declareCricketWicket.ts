import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../sport/field/AutoMovieArchetypeCricketWicket";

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
  const offset: number = (0.2286 - diameter) / 2;
  const barrel: number = 0.054 / 2;
  const y: number = height + 0.003;
  const stumps = [
    { name: "leftStump", x: -offset },
    { name: "middleStump", x: 0 },
    { name: "rightStump", x: offset },
  ] as const;
  const bails = [
    { name: "leftBail", sign: -1, x: -offset / 2 },
    { name: "rightBail", sign: 1, x: offset / 2 },
  ] as const;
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
            radius: diameter / 2,
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: height } },
          },
        }),
      ),
      ...bails.flatMap(({ name, sign, x }): IAutoMovieModelElement[] => [
        {
          id: name,
          color: "#ead5ad",
          shape: {
            type: "strut",
            radius: 0.009,
            from: { part: null, offset: { x: x - barrel, y } },
            to: { part: null, offset: { x: x + barrel, y } },
          },
        },
        {
          id: `${name}Spigot`,
          color: "#ead5ad",
          shape: {
            type: "strut",
            radius: 0.004,
            from: {
              part: null,
              offset: { x: x - sign * (barrel + 0.0206), y },
            },
            to: { part: null, offset: { x: x + sign * (barrel + 0.035), y } },
          },
        },
      ]),
    ],
    sites: [
      ...stumps.map(
        ({
          name,
          x,
        }): IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: null, offset: { x, y: height / 2 } },
        }),
      ),
      ...bails.map(
        ({
          name,
          x,
        }): IAutoMovieModelSite<AutoMovieArchetypeCricketWicket.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: null, offset: { x, y } },
        }),
      ),
    ],
    // Assembly mass is provisional for staging because Law 8 gives no weight.
    physics: { mass: 1.5, material: "wood" },
  };
}
