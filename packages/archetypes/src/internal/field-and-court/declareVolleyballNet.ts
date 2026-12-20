import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";
import { VOLLEYBALL_NET_ANTENNA_ABOVE } from "./VOLLEYBALL_NET_ANTENNA_ABOVE";
import { VOLLEYBALL_NET_SIDE } from "./VOLLEYBALL_NET_SIDE";

/**
 * A net hung by its top at its class's height, an antenna over each side line
 * and round posts outside them.
 */
export function declareVolleyballNet(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeGoal.Dimension>,
  params: AutoMovieArchetypeVolleyballNet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const board = { dimension: "board" } as const;
  const post = { dimension: "post" } as const;
  const mass = { dimension: "mass" } as const;
  // The posts stand the drawn offset outside the side lines.
  const stand = (toward: number) => ({ operator: "+", left: toward * VOLLEYBALL_NET_SIDE, right: { operator: "*", left: { dimension: "offset" }, right: toward } } as const);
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
    type: "model",
    location: params.location,
    id: params.id ?? "volleyballNet",
    name: GOAL_BUILD_NAMES.volleyballNet,
    draw,
    parts: [
      ...sides.map(
        ({ name, post: x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension> => ({
          id: `post-${name}`,
          color: "#d0d4d8",
          shape: {
            type: "strut",
            radius: params.postDiameter / 2,
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: post } },
          },
        }),
      ),
      {
        id: "net",
        color: "#1d1d1d",
        density: params.netDensity,
        shape: {
          type: "box",
          width,
          height: board,
          depth: params.meshDepth,
        },
      },
      ...sides.map(
        ({ name, sideline: x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeGoal.Dimension> => ({
          id: `antenna-${name}`,
          color: "#e53935",
          shape: {
            type: "strut",
            radius: params.antennaRadius,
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
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeVolleyballNet.Affordance>, AutoMovieArchetypeGoal.Dimension> => ({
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
