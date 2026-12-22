import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_SLOTS } from "./HOLSTER_SLOTS";
import { drawHolster } from "./drawHolster";

/**
 * A cartridge box on its bottom, its back to the wearer at `x = 0`: the box,
 * the flap hinged along its back top edge, the loose cartridges' places on its
 * top and the loops at its back.
 */
export function declareCartridgeBox(
  params: Parameters<typeof drawHolster>[1] & {
    location: IAutoMovieCompilerLocation;
    id?: string;
  },
  seed?: number,
):IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const thickness = { dimension: "thickness" } as const;
  const width = { dimension: "width" } as const;
  const flapThickness = { dimension: "flapThickness" } as const;
  const flapOpen = { dimension: "flapOpen" } as const;
  const mass = { dimension: "mass" } as const;
  const leather: string = "#1f1a17";
  const loops = {
    part: "box",
    align: { x: "min" },
    facing: FACING_WEARER,
  } as const;
  const slots: number = params.slots ?? HOLSTER_SLOTS.pouch!.slots;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "cartridge box",
    draw: drawHolster("pouch", { ...params, slots }, seed),
    parts: [
      {
        id: "box",
        color: leather,
        shape: { type: "box", width: thickness, height: depth, depth: length },
      },
      {
        id: "lid",
        color: leather,
        shape: {
          type: "box",
          width: thickness,
          height: flapThickness,
          depth: width,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "box", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "box", align: { y: "max" } },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "box",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: flapOpen,
        carries: ["lid"],
      },
    ],
    sites: [
      ...CARTRIDGE_BOX_PLACES.tins
        .flatMap(({ start, length: tin, rows }) =>
          Array.from({ length: rows }, (_, row) => ({ start, tin, rows, row })),
        )
        .flatMap((row) => [
          { ...row, x: -CARTRIDGE_BOX_PLACES.column },
          { ...row, x: CARTRIDGE_BOX_PLACES.column },
        ])
        .slice(0, slots)
        .map(
          ({ start, tin, rows, row, x }, index) =>
            ({
              id: `slot${index + 1}` as `slot${number}`,
              kind: "socket",
              at: {
                part: "box",
                align: { y: "max" },
                spread: {
                  index: row,
                  count: rows,
                  course: {
                    type: "line",
                    along: "z",
                    align: "min",
                    length: tin,
                    space: "around",
                  },
                },
                offset: { x, z: start },
              },
            }) as const,
        ),
      { id: "strap", kind: "hook", at: loops },
      { id: "belt", kind: "hook", at: loops },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
