import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Four walls round a rectangular opening that runs through them, as the leather of a pouch or the
 * wood of a scabbard stands round what it holds: `<name>Left`, `Right`, `Front` and `Back`.
 *
 * An opening along `Z` has its front wall on top and its back wall below.
 *
 * @param name What the names of the walls begin with.
 * @param through The axis along which the opening runs.
 * @param outer Its middle and its outer sizes, metres.
 * @param wall The thickness of the walls, metres.
 * @param more Its matter and what carries it.
 */
export function sleevePieces(
  name: string,
  through: "y" | "z",
  outer: { readonly at: IObjectPart.Point; readonly size: IObjectPart.Point },
  wall: Measure,
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3" | "on">,
): Record<string, IObjectPart.IPiece> {
  const [x, y, z] = outer.at;
  const [width, height, depth] = outer.size;
  const inner: Measure = less(width, times(2, wall));
  const flank = (side: 1 | -1): IObjectPart.IPiece =>
    boxPiece([wall, height, depth], {
      ...more,
      at: [plus(x, times(times(0.5, side), less(width, wall))), y, z],
    });
  const across = (side: 1 | -1): IObjectPart.IPiece =>
    through === "y"
      ? boxPiece([inner, height, wall], {
          ...more,
          at: [x, y, plus(z, times(times(0.5, side), less(depth, wall)))],
        })
      : boxPiece([inner, wall, depth], {
          ...more,
          at: [x, plus(y, times(times(0.5, side), less(height, wall))), z],
        });
  return {
    [`${name}Left`]: flank(1),
    [`${name}Right`]: flank(-1),
    [`${name}Front`]: across(1),
    [`${name}Back`]: across(-1),
  };
}
