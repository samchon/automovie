import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { sprungClampDrawings } from "../prop-detail/sprungClampDrawings";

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
 * @param color The finish on both jaws and their backing.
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
  color: string,
): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly mount: IObjectPart.ISite;
} {
  const { width, depth, thickness, opening, travel, bevel } = size;
  const seat: Measure = plus(foot, thickness);
  const upper: Measure = plus(seat, opening);
  const tall: Measure = plus(opening, travel, times(2, thickness));
  const [lowerJaw, upperJaw, back] = sprungClampDrawings<string>(MEASURE.over(bevel, thickness));
  const jaw = (y: Measure, by: string, drawing: IObjectPart.IPiece["drawing"]): IObjectPart.IPiece => ({
    ...boxPiece([width, thickness, depth], {
      matter: "plastic",
      color,
      at: [0, plus(y, times(0.5, thickness)), 0],
      on: by,
    }),
    drawing,
  });
  return {
    pieces: {
      lowerJaw: jaw(foot, on, lowerJaw.form),
      upperJaw: jaw(upper, "clampOpening", upperJaw.form),
      clampBack: {
        ...boxPiece([size.backWidth, tall, thickness], {
          matter: "plastic",
          color,
          at: [0, plus(foot, times(0.5, tall)), less(times(-0.5, depth), times(0.5, thickness))],
          on,
        }),
        drawing: back.form,
      },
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
