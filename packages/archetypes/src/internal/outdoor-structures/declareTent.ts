import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { ITentChoices } from "./ITentChoices";
import { TENT_SLAB } from "./TENT_SLAB";

/**
 * The side walls' box under two roof slabs that rise from the walls' tops to
 * the ridge, with a vestibule at each end out to half the base length.
 */
export function declareTent(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTent.Dimension, ITentChoices>,
  params: AutoMovieArchetypeTent.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTent.Affordance,
  AutoMovieArchetypeTent.Dimension
> {
  const width = { dimension: "width" } as const;
  const ridge = { dimension: "ridge" } as const;
  const centre = { dimension: "centre" } as const;
  const wall = { dimension: "wall" } as const;
  const base = { dimension: "base" } as const;
  const endWidth = { dimension: "endWidth" } as const;
  const door = { dimension: "door" } as const;
  const doorWidth = { dimension: "doorWidth" } as const;
  const innerWidth = { dimension: "innerWidth" } as const;
  const innerHeight = { dimension: "innerHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const color: string = "#c9c2a8";
  const slab = { operator: "*", left: TENT_SLAB, right: width } as const;
  const rise = { operator: "-", left: centre, right: wall } as const;
  const reach = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: base, right: ridge },
  } as const;
  const roofs = [
    { roof: "roofLeft", eave: "max" },
    { roof: "roofRight", eave: "min" },
  ] as const;
  const ends = [
    { end: "vestibuleFront", outer: "max", inner: "min" },
    { end: "vestibuleBack", outer: "min", inner: "max" },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tent",
    name: "relief family tent",
    draw,
    parts: [
      {
        id: "walls",
        color,
        shape: { type: "box", width, height: wall, depth: ridge },
      },
      ...roofs.map(({ roof, eave }) => ({
        id: roof,
        color,
        shape: {
          type: "plate" as const,
          width: ridge,
          thickness: slab,
          across: { x: 0, y: 0, z: eave === "max" ? 1 : -1 },
          from: {
            part: "walls",
            align: { x: eave, y: "max" as const },
          },
          to: {
            part: "walls",
            align: { y: "max" as const },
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
