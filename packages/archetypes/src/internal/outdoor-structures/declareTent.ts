import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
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
  const slab: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: TENT_SLAB, powers: { width: 1 } }] },
    { width },
  );
  const rise: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { centre: 1 } },
        { factor: -1, powers: { wall: 1 } },
      ],
    },
    { centre, wall },
  );
  const span: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { base: 1 } },
        { factor: -1, powers: { ridge: 1 } },
      ],
    },
    { base, ridge },
  );
  const reach: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { span: 1 } }] },
    { span },
  );
  const roofs = [
    { roof: "roofLeft", eave: "max" },
    { roof: "roofRight", eave: "min" },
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
      ...roofs.map(({ roof, eave }) => ({
        id: roof,
        color,
        // The line climbs the gable at the front, so its board runs back by the
        // ridge's length and is as wide as the slab is thick.
        shape: {
          type: "plate" as const,
          width: slab,
          thickness: ridge,
          from: {
            part: "walls",
            align: { x: eave, y: "max" as const, z: "max" as const },
          },
          to: {
            part: "walls",
            align: { y: "max" as const, z: "max" as const },
            offset: { y: rise },
          },
          lies: "above" as const,
        },
      })),
      ...ends.map(({ end }) => ({
        id: end,
        color,
        shape: {
          type: "box" as const,
          width: endWidth,
          height: door,
          depth: reach,
        },
      })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "walls", align: { y: "min" } } },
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
