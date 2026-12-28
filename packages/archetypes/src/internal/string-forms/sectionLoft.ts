import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;
type Row = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

const { plus, less, times, least } = MEASURE;

/**
 * A straight piece through rectangles with cut corners, such as a neck, a board or a bridge.
 *
 * @param plane The plane of the sections: `xz` runs along `Y`, and `xy` along `Z`.
 * @param sections Two or more sections in order along the piece.
 * @param more Its place, matter and mass, `chamfer`, the length cut from the corners in shares
 *   of the lesser half of a section, and `carving`, its form at high detail from the corners of its
 *   sections.
 */
export function sectionLoft(
  plane: "xz" | "xy",
  sections: readonly ISection[],
  more: Omit<IObjectPart.IPiece, "shape" | "volume" | "drawing"> & {
    readonly chamfer: number;
    readonly carving?: (rows: readonly Row[]) => IObjectPart.IPiece["drawing"];
  },
): IObjectPart.IPiece {
  const { chamfer, carving, ...rest } = more;
  const rows: readonly Row[] = sections.map(({ at, half: [across, thick], middle }) =>
    chamferedSection<string>(plane, at, across, thick, times(chamfer, least(across, thick)), {
      x: 0,
      other: middle,
    }),
  );
  // Each cut corner takes half the square of its cut from the rectangle.
  const area = ([across, thick]: ISection["half"]): Measure => {
    const cut: Measure = times(chamfer, least(across, thick));
    return less(times(4, times(across, thick)), times(2, times(cut, cut)));
  };
  // Simpson's rule holds for a piece whose sides are straight.
  const volume: Measure = plus(
    ...sections.slice(1).map((far, index): Measure => {
      const near: ISection = sections[index]!;
      const between = (axis: 0 | 1): Measure => times(0.5, plus(near.half[axis], far.half[axis]));
      return times(
        times(1 / 6, less(far.at, near.at)),
        plus(area(near.half), times(4, area([between(0), between(1)])), area(far.half)),
      );
    }),
  );
  return {
    ...rest,
    shape: { type: "loft", outer: rows },
    volume,
    ...(carving !== undefined ? { drawing: carving(rows) } : {}),
  };
}

interface ISection {
  /** Its place along the piece, metres. */
  readonly at: Measure;

  /** Half its size along `X` and along the other axis of its plane, metres. */
  readonly half: readonly [Measure, Measure];

  /** Its middle on that other axis, metres. */
  readonly middle: Measure;
}
