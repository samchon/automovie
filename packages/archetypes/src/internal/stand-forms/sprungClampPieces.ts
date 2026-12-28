import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The clamp that holds a phone upright, facing `+Z`: the pieces `lowerJaw`, `upperJaw` and,
 * behind both, a `clampBack` tall enough for the drawn jaw, with the move `clampOpening`.
 *
 * The upper jaw stands where a staging draws it, as it does on a phone.
 *
 * @param size Width and depth of the jaws, their thickness, the distance between them when
 *   shut and how far the upper one draws up, the width of the back and the bevel of all three.
 * @param foot The height of the lower jaw's underside; its middle is on the axis.
 * @param on What carries the clamp.
 */
export function sprungClampPieces(
  size: Readonly<
    Record<
      "width" | "depth" | "thickness" | "opening" | "travel" | "backWidth" | "bevel",
      Measure
    >
  >,
  foot: Measure,
  on: string,
): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly mount: IObjectPart.ISite;
} {
  const { width, depth, thickness, opening, travel, bevel } = size;
  const seat: Measure = plus(foot, thickness);
  const upper: Measure = plus(seat, opening);
  const tall: Measure = plus(opening, travel, times(2, thickness));
  const jaw = (y: Measure, by: string): IObjectPart.IPiece =>
    boxPiece([width, thickness, depth], {
      matter: "plastic",
      bevel,
      at: [0, plus(y, times(0.5, thickness)), 0],
      on: by,
    });
  return {
    pieces: {
      lowerJaw: jaw(foot, on),
      upperJaw: jaw(upper, "clampOpening"),
      clampBack: boxPiece([size.backWidth, tall, thickness], {
        matter: "plastic",
        bevel,
        at: [0, plus(foot, times(0.5, tall)), less(times(-0.5, depth), times(0.5, thickness))],
        on,
      }),
    },
    moves: {
      clampOpening: {
        type: "slide",
        range: [0, travel],
        at: [0, plus(upper, thickness), 0],
        on,
      },
    },
    mount: {
      at: [0, seat, 0],
      surface: { type: "rectangle", width, depth },
      matter: "plastic",
      on,
    },
  };
}
