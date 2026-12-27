import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

type Ring<D extends string> = readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[];

/**
 * How a sheet facing its own `+Z` turns onto each side of a part. On the top
 * the outline's `+Y` is the part's `-Z`, on the underside its `+Z`, and on the
 * other sides it stays up.
 */
const SIDES = {
  top: { align: { y: "max" }, turn: { x: -90 } },
  underside: { align: { y: "min" }, turn: { x: 90 } },
  front: { align: { z: "max" }, turn: {} },
  back: { align: { z: "min" }, turn: { y: 180 } },
  left: { align: { x: "max" }, turn: { y: 90 } },
  right: { align: { x: "min" }, turn: { y: -90 } },
} as const;

/**
 * A flat marking painted on one side of a part: a pip, a square, a printed
 * sign. It has no thickness, mass or collider.
 *
 * @param id The marking's part id.
 * @param part The part it is painted on.
 * @param side The side of that part, `front` toward `+Z` and `left` toward `+X`.
 * @param outline Its outline about the middle of that side.
 * @param color Its flat colour.
 * @param holes Outlines it leaves open, such as that of another marking.
 * @returns The declared part and its place.
 */
export function paintedMark<D extends string>(
  id: string,
  part: string,
  side: "top" | "underside" | "front" | "back" | "left" | "right",
  outline: Ring<D>,
  color: string,
  holes?: readonly Ring<D>[],
): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>;
  connection: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>;
} {
  return {
    part: {
      id,
      shape: {
        type: "sheet",
        outline,
        ...(holes === undefined ? {} : { holes }),
      },
      color,
    },
    connection: { parent: { part, ...SIDES[side] }, child: { part: id } },
  };
}
