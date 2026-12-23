
import { radiusValue } from "../engineViewConic/radiusValue";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";

/**
 * Read the source radius toward each box corner.
 *
 * A failed source or unread ray keeps zero, since a faulted section is still
 * published with its fault.
 */
export function diagonals(
  section: IAutoMovieViewSection.ISection,
): IAutoMovieQuarters<number> {
  const e: IAutoMovieQuarters<number> = section.box.extents;
  return [0, 1, 2, 3].map((q: number): number => {
    const r: number | null = radiusValue(
      section.conics,
      section.guides[q]!.angle + Math.atan2(e[(q + 1) % 4]!, e[q]!),
    );
    return r === null ? 0 : r;
  }) as IAutoMovieQuarters<number>;
}
