import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "./bevelledBlock";
import { placeAt } from "./placeAt";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * The clamp that holds a phone upright, facing `+Z`: the parts `lowerJaw`,
 * `upperJaw` and, behind both, a `clampBack` tall enough for the drawn jaw.
 *
 * @param size Width and depth of the jaws, their thickness, the distance
 *   between them when closed and how far the upper one draws up. `backWidth` and
 *   `bevel` are authored shares of the jaws' width and thickness when absent.
 * @param seat Height of the lower jaw's top, on which the phone stands.
 * @param color Its flat colour.
 * @returns Its parts and their places.
 */
export function sprungClamp<D extends string>(
  size: Readonly<
    Record<"width" | "depth" | "thickness" | "opening" | "travel", Bind<D>> &
      Partial<Record<"backWidth" | "bevel", Bind<D>>>
  >,
  seat: Bind<D>,
  color: string,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const { width, depth, thickness, opening, travel } = size;
  const { backWidth = scaled(0.6, width), bevel = scaled(0.15, thickness) } = size;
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
      placeAt("lowerJaw", { y: seat }, { y: "max" }),
      placeAt("upperJaw", { y: sum(seat, opening) }, { y: "min" }),
      placeAt(
        "clampBack",
        { y: sum(seat, scaled(-1, thickness)), z: scaled(-0.5, depth) },
        { y: "min", z: "max" },
      ),
    ],
  };
}
