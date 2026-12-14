import type {
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
} from "@automovie/interface";

import type { IBuiltSpaceSliceSegment } from "./IBuiltSpaceSliceSegment";
import type { IInterval } from "./IInterval";
import type { ISection } from "./ISection";
import type { ISliceWindow } from "./ISliceWindow";
import { cellSection } from "./cellSection";
import { clipInterval } from "./clipInterval";
import { clipLine } from "./clipLine";
import { pointAt } from "./pointAt";
import { sharesFacing } from "./sharesFacing";
import { shellSection } from "./shellSection";
import { subtract } from "./subtract";

/**
 * The plan boundary of one logical space's stated volume cut at one height:
 * the segments where its section at `height` meets what lies outside it.
 *
 * A celled space's section is the union of its cells' convex sections. Each
 * cell plane with a horizontal normal component bounds its cell's section
 * along a line, cut to the part every other plane of the cell admits, with the
 * containment slack builtSpaceContainsPoint uses. A part of that edge another
 * cell also holds is inside the union and dropped, unless the other cell bounds
 * it with a plane facing the same way, so cells sharing an outer wall keep it
 * while two cells meeting at a seam lose it. A plane with no horizontal
 * component only says whether its cell reaches this height. A shelled space's
 * boundary is the section of every shell triangle at `height`; a triangle lying
 * in that plane is left out, and one touching it at a vertex gives that point.
 *
 * Edges of unbounded or large cells are kept only inside `window`, a plan box
 * the caller chooses to hold everything it measures. A point section, such as
 * a cell closed to a single point, gives a segment of zero length, so the
 * boundary is never empty while the space holds a point at this height.
 * Parameter space: Logical space whose stated volume is cut.
 * Parameter height: World height of the cut, metres.
 * Parameter window: The plan box, in world metres, the edges are kept within.
 * Returns: The boundary segments, at `height`, in cell or triangle order.
 */
export function builtSpaceSliceBoundary(
  space: IAutoMovieBuiltSpace,
  height: number,
  window: ISliceWindow,
): IBuiltSpaceSliceSegment[] {
  if (space.shell !== undefined) return shellSection(space, height);
  const sections: ISection[] = space.cells
    .map((cell: IAutoMovieConvexSpaceCell): ISection | null =>
      cellSection(cell, height),
    )
    .filter(
      (section: ISection | null): section is ISection => section !== null,
    );
  const segments: IBuiltSpaceSliceSegment[] = [];
  sections.forEach((section: ISection, index: number): void => {
    for (const line of section.lines) {
      const edge: IInterval | null = clipLine(line, section.lines, window);
      if (edge === null) continue;
      const covered: IInterval[] = [];
      sections.forEach((other: ISection, otherIndex: number): void => {
        if (otherIndex === index) return;
        const part: IInterval | null = clipInterval(line, edge, other.lines);
        if (part !== null && !sharesFacing(line, part, other.lines))
          covered.push(part);
      });
      for (const piece of subtract(edge, covered))
        segments.push({
          from: pointAt(line, piece.lo, height),
          to: pointAt(line, piece.hi, height),
        });
    }
  });
  return segments;
}
