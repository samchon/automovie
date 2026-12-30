import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;
type Row = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

const { times, least } = MEASURE;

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
  more: Omit<IObjectPart.IPiece, "shape" | "drawing"> & {
    readonly chamfer: Measure;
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
  return {
    ...rest,
    shape: { type: "loft", outer: rows },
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
