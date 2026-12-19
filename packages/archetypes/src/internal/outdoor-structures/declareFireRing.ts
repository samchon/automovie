import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_SEGMENTS } from "./FIRE_RING_SEGMENTS";
import type { IFireRingChoices } from "./IFireRingChoices";

/**
 * A wall of flat plates whose outer faces touch the outside circle, the middle
 * of one of them toward `+Z`.
 */
export function declareFireRing(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeFireRing.Dimension,
    IFireRingChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  AutoMovieArchetypeFireRing.Dimension
> {
  const { diameter, height, wall, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFireRing.Dimension, number>
  >;
  const values = { diameter, wall };
  const outer: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    values,
  );
  const inner: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { diameter: 1 } },
        { factor: -1, powers: { wall: 1 } },
      ],
    },
    values,
  );
  /** Half a plate's share of the circle: fixed by how it is drawn. */
  const turn: number = 180 / FIRE_RING_SEGMENTS;
  return {
    id,
    name: "fire ring",
    dimensions,
    parts: [
      {
        id: "plate",
        color: "#3a3a3a",
        surface: "steel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer, inner },
            { y: height, outer, inner },
          ],
          segments: FIRE_RING_SEGMENTS,
          arc: { from: turn, to: turn + 360 },
          radii: "face",
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "plate" } }],
    sites: [
      {
        id: "rim",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "plate",
          align: { y: "max", z: "max" },
          offset: {
            z: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: -0.5, powers: { wall: 1 } }] },
              values,
            ),
          },
        },
      },
      {
        id: "fire",
        kind: "socket",
        direction: "along",
        at: { part: null },
      },
    ],
    physics: { mass, material: "steel" },
  };
}
