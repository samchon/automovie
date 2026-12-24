import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "./bevelledBlock";

/**
 * The clamp that holds a phone upright, facing `+Z`: the parts `lowerJaw`,
 * `upperJaw` and, behind both, a `clampBack` tall enough for the drawn jaw.
 *
 * @param size Width and depth of the jaws, their thickness, the distance
 *   between them when closed and how far the upper one draws up. `backWidth` and
 *   `bevel` are authored shares of the jaws' width and thickness when absent.
 * @param seat Where the lower jaw is held.
 * @param color Its flat colour.
 * @param held The face of the lower jaw at that place: its top, on which the phone
 *   stands, when absent.
 * @returns Its parts and their places.
 */
export function sprungClamp<D extends string>(
  size: Readonly<
    Record<"width" | "depth" | "thickness" | "opening" | "travel", Bind<D>> &
      Partial<Record<"backWidth" | "bevel", Bind<D>>>
  >,
  seat: Connection<D>["parent"],
  color: string,
  held: "min" | "max" = "max",
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: Connection<D>[];
} {
  const { width, depth, thickness, opening, travel } = size;
  const { backWidth = scaled(0.6, width), bevel = scaled(
    0.15,
    thickness,
  ) } = size;
  const jaw = { x: width, y: thickness, z: depth };
  return {
    parts: [
      bevelledBlock("lowerJaw", jaw, bevel, color),
      bevelledBlock("upperJaw", jaw, bevel, color),
      bevelledBlock(
        "clampBack",
        {
          x: backWidth,
          y: sum(sum(opening, travel), scaled(2, thickness)),
          z: thickness,
        },
        bevel,
        color,
      ),
    ],
    connections: [
      { parent: seat, child: { part: "lowerJaw", align: { y: held } } },
      {
        parent: {
          part: "lowerJaw",
          align: { y: "max" },
          offset: { y: opening },
        },
        child: { part: "upperJaw", align: { y: "min" } },
      },
      {
        parent: { part: "lowerJaw", align: { y: "min", z: "min" } },
        child: { part: "clampBack", align: { y: "min", z: "max" } },
      },
    ],
  };
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

type Connection<D extends string> = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelConnection,
  D
>;
