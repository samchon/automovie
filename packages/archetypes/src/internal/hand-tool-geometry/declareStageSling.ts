import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { THROWERS_ESTIMATES } from "../handheld-accessories/THROWERS_ESTIMATES";
import { combine } from "../model-laws/combine";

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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageSling.Dimension, number>
  >;
  const { length, shaftDiameter, pouchLength, pouchWidth, mass } = values;
  const { loop, knot } = THROWERS_ESTIMATES;
  const wool: string = "#a08a6a";
  const cordRadius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
    values,
  );
  const cords = [
    { id: "cord-loop", from: { part: "pouch", align: { z: "max" } } },
    { id: "cord-release", from: { part: "pouch", align: { z: "min" } } },
  ] as const;
  const hand: IAutoMovieModelAnchor = {
    part: "pouch",
    // Both cords end the same distance from their pouch ends, so the hand is
    // where a line lowered over the pouch's middle first comes that near.
    cast: {
      from: { part: "pouch", offset: { y: length } },
      toward: { x: 0, y: -1, z: 0 },
      stop: {
        // Half of the cord the pouch does not take, for each side.
        distance: AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 0.5, powers: { length: 1 } },
              { factor: -0.5, powers: { pouchLength: 1 } },
            ],
          },
          values,
        ),
        from: cords[0].from,
      },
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
            shape: { type: "strut", radius: cordRadius, from, to: hand },
          }) as const,
      ),
      {
        id: "loop",
        color: wool,
        shape: { type: "sphere", radius: combine([0.5, loop]) },
      },
      {
        id: "knot",
        color: wool,
        shape: { type: "sphere", radius: combine([0.5, knot]) },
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
