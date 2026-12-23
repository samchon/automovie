import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { FACING_WEARER } from "./FACING_WEARER";
import { UPRIGHT } from "./UPRIGHT";
import { declareSleeve } from "./declareSleeve";
import { drawHolster } from "./drawHolster";

/**
 * A cartridge box on its bottom, its back to the wearer at `x = 0`: the hollow
 * box, the flap hinged along its back top edge, the floor of the tins' upper
 * parts with the loose cartridges' places on it, and the loops at its back.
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
    axes: "model",
    facing: FACING_WEARER,
  } as const;
  const wall = { dimension: "wall" } as const;
  const walls = { operator: "*", left: 2, right: wall } as const;
  const opening = {
    across: { operator: "-", left: thickness, right: walls },
    along: { operator: "-", left: length, right: walls },
  } as const;
  const floor = {
    type: "box",
    width: opening.across,
    height: wall,
    depth: opening.along,
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "holster",
    name: "cartridge box",
    draw: drawHolster("pouch", params, seed),
    parts: [
      declareSleeve(
        "box",
        leather,
        { across: thickness, along: length, height: depth },
        opening,
      ),
      { id: "bottom", color: leather, shape: floor },
      { id: "tins", color: "#b9bcc0", shape: floor },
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
        child: { part: "box", align: { x: "min", z: "min" }, turn: UPRIGHT },
      },
      {
        parent: { part: "box", align: { z: "min" }, turn: UPRIGHT },
        child: { part: "bottom", align: { y: "min" } },
      },
      {
        parent: {
          part: "box",
          align: { z: "max" },
          offset: { z: -CARTRIDGE_BOX_PLACES.deep },
          turn: UPRIGHT,
        },
        child: { part: "tins", align: { y: "max" } },
      },
      {
        parent: { part: "box", align: { z: "max" }, turn: UPRIGHT },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "box",
          align: { x: "min", z: "max" },
          axes: "model",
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
        // @todo A site cannot depend on a count, nor a repeat round half of one.
        // `when` on `slots`, or a repeat over a list of places, replaces the slice.
        .slice(0, params.slots)
        .map(
          ({ start, tin, rows, row, x }, index) =>
            ({
              id: `slot${index + 1}` as `slot${number}`,
              kind: "socket",
              at: {
                part: "tins",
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
