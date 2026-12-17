import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../nature/AutoMovieArchetypeTent";
import type { ITentChoices } from "./ITentChoices";
import { TENT_SLAB } from "./TENT_SLAB";

/**
 * The side walls' box under two roof slabs that rise from the walls' tops to
 * the ridge, with a vestibule at each end out to half the base length.
 */
export function declareTent(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeTent.Dimension,
    ITentChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTent.Affordance,
  AutoMovieArchetypeTent.Dimension
> {
  const {
    width,
    ridge,
    centre,
    wall,
    base,
    endWidth,
    door,
    doorWidth,
    innerWidth,
    innerHeight,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTent.Dimension, number>
  >;
  const color: string = "#c9c2a8";
  const half: number = width / 2;
  const rise: number = centre - wall;
  const roofs = [
    { roof: "roofLeft", eave: "max", sign: 1 },
    { roof: "roofRight", eave: "min", sign: -1 },
  ] as const;
  const ends = [
    { end: "vestibuleFront", outer: "max", inner: "min" },
    { end: "vestibuleBack", outer: "min", inner: "max" },
  ] as const;
  return {
    id,
    name: "relief family tent",
    dimensions,
    parts: [
      {
        id: "walls",
        color,
        shape: { type: "box", width, height: wall, depth: ridge },
      },
      ...roofs.map(({ roof }) => ({
        id: roof,
        color,
        shape: {
          type: "box" as const,
          width: Math.hypot(half, rise),
          height: width * TENT_SLAB,
          depth: ridge,
        },
      })),
      ...ends.map(({ end }) => ({
        id: end,
        color,
        shape: {
          type: "box" as const,
          width: endWidth,
          height: door,
          depth: (base - ridge) / 2,
        },
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "walls", align: { y: "min" } } },
      ...roofs.map(({ roof, eave, sign }) => ({
        parent: {
          part: "walls",
          align: { x: eave, y: "max" as const },
          offset: { x: (-sign * half) / 2, y: rise / 2 },
          facing: {
            out: { x: sign * rise, y: half, z: 0 },
            along: { x: half, y: -sign * rise, z: 0 },
          },
        },
        child: { part: roof },
      })),
      ...ends.map(({ end, outer, inner }) => ({
        parent: { part: "walls", align: { y: "min" as const, z: outer } },
        child: { part: end, align: { y: "min" as const, z: inner } },
      })),
    ],
    sites: (
      [
        ["frontDoor", "vestibuleFront", "max", doorWidth, door],
        ["backDoor", "vestibuleBack", "min", doorWidth, door],
        ["frontInnerDoor", "walls", "max", innerWidth, innerHeight],
        ["backInnerDoor", "walls", "min", innerWidth, innerHeight],
      ] as const
    ).map(([site, part, z, across, height]) => ({
      id: site,
      kind: "aperture",
      at: { part, align: { y: "min", z } },
      width: across,
      height,
    })),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
