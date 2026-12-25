import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IBoxRow } from "./IBoxRow";
import { declareBoxes } from "./declareBoxes";

/**
 * The four walls of an open tray, standing on the edges of its floor. The side
 * walls run the whole depth and the end walls close between them.
 */
export function declareTrayWalls<D extends string>(tray: {
  /** The box part that is the tray's floor. */
  floor: string;

  /** Outside width and depth of that floor, metres. */
  width: Bind<number, D>;
  depth: Bind<number, D>;

  /** Height of the walls above the floor, metres. */
  rise: Bind<number, D>;

  /** Thickness of the walls, metres. */
  wall: Bind<number, D>;

  /** What the walls are made of. */
  finish: Bind<Pick<IBoxRow, "color" | "density" | "opacity">, D>;
}) {
  const { floor, width, depth, rise, wall, finish } = tray;
  return declareBoxes<D>([
    ...(
      [
        ["leftWall", "max"],
        ["rightWall", "min"],
      ] as const
    ).map(([id, x]): Bind<IBoxRow, D> => ({
      id,
      size: [wall, rise, depth],
      on: { part: floor, align: { x, y: "max" } },
      by: { x, y: "min" },
      ...finish,
    })),
    ...(
      [
        ["frontWall", "max"],
        ["backWall", "min"],
      ] as const
    ).map(([id, z]): Bind<IBoxRow, D> => ({
      id,
      size: [difference(width, scaled(2, wall)), rise, wall],
      on: { part: floor, align: { y: "max", z } },
      by: { y: "min", z },
      ...finish,
    })),
  ]);
}

type Bind<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
