import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSling } from "../../props/equipment/AutoMovieArchetypeStageSling";
import { THROWERS_ESTIMATES } from "../handheld-accessories/THROWERS_ESTIMATES";

/**
 * A sling hung folded from the hand. Two taut cords of equal length run from the
 * ends of the pouch up to the hand, where the finger loop and the release knot
 * sit side by side.
 */
export function declareStageSling(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageSling.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSling.Affordance,
  AutoMovieArchetypeStageSling.Dimension
> {
  const { length, shaftDiameter, pouchLength, pouchWidth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStageSling.Dimension, number>
    >;
  const { loop, knot } = THROWERS_ESTIMATES;
  const wool: string = "#a08a6a";
  const cords = [
    { id: "cord-loop", from: { part: "pouch", align: { z: "max" } } },
    { id: "cord-release", from: { part: "pouch", align: { z: "min" } } },
  ] as const;
  const hand: IAutoMovieModelAnchor = {
    part: "pouch",
    start: {
      type: "meeting",
      of: cords.map(({ from }) => ({
        from,
        distance: (length - pouchLength) / 2,
      })),
      toward: { x: 0, y: 1, z: 0 },
    },
  };
  return {
    id,
    name: "sling",
    dimensions,
    parts: [
      {
        id: "pouch",
        color: wool,
        shape: {
          type: "box",
          width: pouchWidth,
          height: shaftDiameter,
          depth: pouchLength,
        },
      },
      ...cords.map(
        ({ id: cord, from }) =>
          ({
            id: cord,
            color: wool,
            shape: { type: "strut", radius: shaftDiameter / 2, from, to: hand },
          }) as const,
      ),
      {
        id: "loop",
        color: wool,
        shape: { type: "sphere", radius: loop / 2 },
      },
      {
        id: "knot",
        color: wool,
        shape: { type: "sphere", radius: knot / 2 },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "pouch" } },
      { parent: hand, child: { part: "loop", align: { x: "min" } } },
      { parent: hand, child: { part: "knot", align: { x: "max" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "loop", facing: { out: { x: 0, y: 0, z: -1 } } },
        grip: "hook",
        aperture: loop,
        length: loop,
      },
      {
        id: "release",
        kind: "handle",
        symmetry: "round",
        at: { part: "knot", facing: { out: { x: 0, y: 0, z: 1 } } },
        grip: "lateral",
        aperture: knot,
        length: knot,
      },
      {
        id: "pouch",
        kind: "socket",
        at: { part: "pouch", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
