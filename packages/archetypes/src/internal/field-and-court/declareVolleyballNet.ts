import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { HALF } from "../model-laws/HALF";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
import { VOLLEYBALL_NET_ANTENNA_ABOVE } from "./VOLLEYBALL_NET_ANTENNA_ABOVE";
import { VOLLEYBALL_NET_ESTIMATES } from "./VOLLEYBALL_NET_ESTIMATES";
import { VOLLEYBALL_NET_SIDE } from "./VOLLEYBALL_NET_SIDE";

/**
 * A net hung by its top at its class's height, an antenna over each side line
 * and round posts outside them.
 */
export function declareVolleyballNet(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeGoal.Dimension,
    { net: AutoMovieArchetypeGoal.IKindNets["volleyballNet"] }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeVolleyballNet.Dimension, number>
  >;
  const { width, height, board, post, mass } = values;
  // The posts stand the drawn offset outside the side lines.
  const stand = (toward: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: toward * VOLLEYBALL_NET_SIDE },
          { factor: toward, powers: { offset: 1 } },
        ],
      },
      values,
    );
  const sides = [
    {
      name: "left",
      site: "leftPost",
      post: stand(1),
      sideline: VOLLEYBALL_NET_SIDE,
    },
    {
      name: "right",
      site: "rightPost",
      post: stand(-1),
      sideline: -VOLLEYBALL_NET_SIDE,
    },
  ] as const;
  return {
    id,
    name: `${dimensions.choices.net}'s ${GOAL_BUILD_NAMES.volleyballNet}`,
    dimensions,
    parts: [
      ...sides.map(
        ({ name, post: x }): IAutoMovieModelElement => ({
          id: `post-${name}`,
          color: "#d0d4d8",
          shape: {
            type: "strut",
            radius: AutoMovieCoreModelCompiler.derive(HALF, {
              a: VOLLEYBALL_NET_ESTIMATES.post,
            }),
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: post } },
          },
        }),
      ),
      {
        id: "net",
        color: "#1d1d1d",
        density: 0.05,
        shape: {
          type: "box",
          width,
          height: board,
          depth: VOLLEYBALL_NET_ESTIMATES.mesh,
        },
      },
      ...sides.map(
        ({ name, sideline: x }): IAutoMovieModelElement => ({
          id: `antenna-${name}`,
          color: "#e53935",
          shape: {
            type: "strut",
            radius: VOLLEYBALL_NET_ESTIMATES.antenna,
            from: { part: "net", align: { y: "min" }, offset: { x } },
            to: {
              part: "net",
              align: { y: "max" },
              offset: { x, y: VOLLEYBALL_NET_ANTENNA_ABOVE },
            },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "net", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height } },
        length: width,
      },
      ...sides.map(
        ({
          name,
          site,
        }): IAutoMovieModelSite<AutoMovieArchetypeVolleyballNet.Affordance> => ({
          id: site,
          kind: "bar",
          symmetry: "round",
          at: {
            part: `post-${name}`,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          length: post,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
