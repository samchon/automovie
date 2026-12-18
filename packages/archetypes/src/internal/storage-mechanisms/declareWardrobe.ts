import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";

/**
 * A door's thickness, how far a pull stands off it and how thick its bar is,
 * and a pull's length: estimates, metres.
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
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStorage.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const { width, height, depth, pullHeight, swing, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStorage.Dimension, number>
    >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { width, depth, pullHeight },
    );
  const carcass: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -PANEL },
  ]);
  const leaf: number = law([{ factor: 0.5, powers: { width: 1 } }]);
  const rear: number = law([{ factor: -0.5, powers: { depth: 1 } }]);
  const low: number = law([
    { factor: 1, powers: { pullHeight: 1 } },
    { factor: -GRIP / 2 },
  ]);
  const high: number = law([
    { factor: 1, powers: { pullHeight: 1 } },
    { factor: GRIP / 2 },
  ]);
  return {
    id,
    name: "wardrobe",
    dimensions,
    parts: [
      {
        id: "carcass",
        shape: { type: "box", width, height, depth: carcass },
        color: "#9b7a55",
        density: 0.3,
      },
      ...DOORS.flatMap(([side, , inner, sign]): IAutoMovieModelElement[] => [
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
        ([side, outer]): IAutoMovieModelConnection => ({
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
      ]): IAutoMovieModelJoint<AutoMovieArchetypeHingedCabinet.Affordance> => ({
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
        ]): IAutoMovieModelSite<AutoMovieArchetypeHingedCabinet.Affordance> => ({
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
