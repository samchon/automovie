import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";

/**
 * A door's thickness, how far a pull stands off it and how thick its bar is,
 * and a pull's length, authored, metres.
 */
const PANEL: number = 0.02;
const PULL: number = 0.012;
const GRIP: number = 0.12;

/** Each door's outer edge, its inner edge and the side of the middle it is on. */
const DOORS = [
  ["left", "max", "min", 1],
  ["right", "min", "max", -1],
] as const;

/**
 * A wardrobe's two doors meet at the middle, hinge on their outer edges and
 * carry a pull near the meeting edge.
 */
export function declareWardrobe(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStorage.Dimension>,
  params: AutoMovieArchetypeHingedCabinet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const pullHeight = { dimension: "pullHeight" } as const;
  const swing = { dimension: "swing" } as const;
  const carcass = { operator: "-", left: depth, right: PANEL } as const;
  const leaf = { operator: "/", left: width, right: 2 } as const;
  const low = { operator: "-", left: pullHeight, right: GRIP / 2 } as const;
  const high = { operator: "+", left: pullHeight, right: GRIP / 2 } as const;
  const rear = { operator: "*", left: depth, right: -0.5 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: "wardrobe",
    draw,
    parts: [
      {
        id: "carcass",
        shape: { type: "box", width, height, depth: carcass },
        color: "#9b7a55",
        // Authored, against the other parts: the carcass is hollow.
        density: 0.3,
      },
      ...DOORS.flatMap(([side, , inner, sign]): Node<IAutoMovieModelElement>[] => [
        {
          id: `door-${side}`,
          shape: { type: "box", width: leaf, height, depth: PANEL },
          color: "#b08a60",
        },
        {
          id: `pull-${side}`,
          shape: {
            type: "strut",
            radius: PULL / 2,
            from: {
              part: `door-${side}`,
              align: { x: inner, y: "min", z: "max" },
              offset: { x: sign * 0.04, y: low, z: PULL },
            },
            to: {
              part: `door-${side}`,
              align: { x: inner, y: "min", z: "max" },
              offset: { x: sign * 0.04, y: high, z: PULL },
            },
          },
          color: "#55595f",
        },
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: rear } },
        child: { part: "carcass", align: { y: "min", z: "min" } },
      },
      ...DOORS.map(
        ([side, outer]): Node<IAutoMovieModelConnection> => ({
          parent: { part: "carcass", align: { x: outer, z: "max" } },
          child: { part: `door-${side}`, align: { x: outer, z: "min" } },
        }),
      ),
    ],
    joints: DOORS.map(
      ([
        side,
        outer,
        ,
        sign,
      ]): Node<IAutoMovieModelJoint<AutoMovieArchetypeHingedCabinet.Affordance>> => ({
        id: `${side}Door`,
        kind: "hinge",
        at: {
          part: "carcass",
          align: { x: outer, y: "min", z: "max" },
          offset: { y: pullHeight, z: PANEL },
          facing: {
            out: { x: 0, y: sign, z: 0 },
            along: { x: -sign, y: 0, z: 0 },
          },
        },
        travel: swing,
        carries: [`door-${side}`, `pull-${side}`],
      }),
    ),
    sites: [
      ...declareStorageFaces(width, height, depth),
      ...DOORS.map(
        ([
          side,
          ,
          inner,
          sign,
        ]): Node<IAutoMovieModelSite<AutoMovieArchetypeHingedCabinet.Affordance>> => ({
          id: `${side}Pull`,
          kind: "handle",
          symmetry: "none",
          at: {
            part: `door-${side}`,
            align: { x: inner, y: "min", z: "max" },
            offset: { x: sign * 0.04, y: pullHeight, z: PULL },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "power",
          aperture: PULL,
          length: GRIP,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
