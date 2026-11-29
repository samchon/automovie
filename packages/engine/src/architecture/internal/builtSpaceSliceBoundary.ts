import {
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";

/*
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
  window: builtSpaceSliceBoundary.IWindow,
): builtSpaceSliceBoundary.ISegment[] {
  if (space.shell !== undefined) return shellSection(space, height);
  const sections: ISection[] = space.cells
    .map((cell: IAutoMovieConvexSpaceCell): ISection | null =>
      cellSection(cell, height),
    )
    .filter(
      (section: ISection | null): section is ISection => section !== null,
    );
  const segments: builtSpaceSliceBoundary.ISegment[] = [];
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

/*
 * The plan box and the segment record builtSpaceSliceBoundary uses.
 */
export namespace builtSpaceSliceBoundary {
  /*
   * A plan box in world metres; Y is ignored.
   */
  export interface IWindow {
    /*
     * The least corner.
     */
    min: IAutoMovieVector3;

    /*
     * The greatest corner.
     */
    max: IAutoMovieVector3;
  }

  /*
   * One boundary segment at the cut height, in world metres.
   */
  export interface ISegment {
    /*
     * One end.
     */
    from: IAutoMovieVector3;

    /*
     * The other end, equal to `from` for a point.
     */
    to: IAutoMovieVector3;
  }
}

/*
 * One cell's section at a height: its plan half-planes `a x + b z <= e`.
 */
interface ISection {
  /*
   * The half-planes whose normal has a horizontal component.
   */
  lines: ILine[];
}

/*
 * One plan half-plane `a x + b z <= e`, with its boundary line parametrized by
 * arc length from the foot of the origin's perpendicular.
 */
interface ILine {
  /*
   * The normal's X component.
   */
  a: number;

  /*
   * The normal's Z component.
   */
  b: number;

  /*
   * The right-hand side at the cut height.
   */
  e: number;

  /*
   * The line's point nearest the origin.
   */
  x0: number;

  /*
   * The line's point nearest the origin.
   */
  z0: number;

  /*
   * Unit direction along the line, X.
   */
  dx: number;

  /*
   * Unit direction along the line, Z.
   */
  dz: number;
}

/*
 * A closed parameter interval.
 */
interface IInterval {
  /*
   * The least parameter.
   */
  lo: number;

  /*
   * The greatest parameter.
   */
  hi: number;
}

/*
 * One cell's plan half-planes at a height, or null when the cell does not reach
 * it.
 */
function cellSection(
  cell: IAutoMovieConvexSpaceCell,
  height: number,
): ISection | null {
  const lines: ILine[] = [];
  for (const plane of cell.planes) {
    const a: number = plane.normal.x;
    const b: number = plane.normal.z;
    const e: number = plane.offset - plane.normal.y * height;
    const square: number = a * a + b * b;
    if (square === 0) {
      if (e + builtSpaceContainmentSlack < 0) return null;
      continue;
    }
    const length: number = Math.sqrt(square);
    lines.push({
      a,
      b,
      e,
      x0: (a * e) / square,
      z0: (b * e) / square,
      dx: -b / length,
      dz: a / length,
    });
  }
  return { lines };
}

/*
 * The part of a line every half-plane admits and the window holds, or null.
 */
function clipLine(
  line: ILine,
  lines: readonly ILine[],
  window: builtSpaceSliceBoundary.IWindow,
): IInterval | null {
  let interval: IInterval | null = clipInterval(
    line,
    { lo: -Infinity, hi: Infinity },
    lines.filter((other: ILine): boolean => other !== line),
  );
  for (const [origin, step, min, max] of [
    [line.x0, line.dx, window.min.x, window.max.x],
    [line.z0, line.dz, window.min.z, window.max.z],
  ] as const) {
    if (interval === null) return null;
    if (step === 0) {
      if (origin < min || origin > max) return null;
      continue;
    }
    const first: number = (min - origin) / step;
    const second: number = (max - origin) / step;
    interval = within(
      interval,
      Math.min(first, second),
      Math.max(first, second),
    );
  }
  return interval;
}

/*
 * The part of an interval along a line that every given half-plane admits,
 * with the containment slack, or null when none does.
 */
function clipInterval(
  line: ILine,
  interval: IInterval,
  lines: readonly ILine[],
): IInterval | null {
  let clipped: IInterval | null = interval;
  for (const other of lines) {
    if (clipped === null) return null;
    // Along the line, `other` reads `rate * s + start <= other.e + slack`.
    const rate: number = other.a * line.dx + other.b * line.dz;
    const start: number = other.a * line.x0 + other.b * line.z0;
    const room: number = other.e + builtSpaceContainmentSlack - start;
    if (rate === 0) {
      if (room < 0) return null;
    } else if (rate > 0) clipped = within(clipped, -Infinity, room / rate);
    else clipped = within(clipped, room / rate, Infinity);
  }
  return clipped;
}

/*
 * Whether another cell bounds a covered part of a line with a plane of its own
 * through that part, facing the same way, so the part stays on the boundary.
 */
function sharesFacing(
  line: ILine,
  part: IInterval,
  lines: readonly ILine[],
): boolean {
  return lines.some(
    (other: ILine): boolean =>
      other.a * line.a + other.b * line.b > 0 &&
      [part.lo, part.hi].every(
        (s: number): boolean =>
          Math.abs(
            other.a * (line.x0 + s * line.dx) +
              other.b * (line.z0 + s * line.dz) -
              other.e,
          ) <= builtSpaceContainmentSlack,
      ),
  );
}

/*
 * An interval narrowed to `[lo, hi]`, or null when nothing is left.
 */
function within(interval: IInterval, lo: number, hi: number): IInterval | null {
  const narrowed: IInterval = {
    lo: Math.max(interval.lo, lo),
    hi: Math.min(interval.hi, hi),
  };
  return narrowed.lo <= narrowed.hi ? narrowed : null;
}

/*
 * What is left of an interval once closed covered parts are taken out. A part
 * left with no length is dropped, unless the interval itself had none and
 * nothing covers it.
 */
function subtract(edge: IInterval, covered: IInterval[]): IInterval[] {
  if (covered.length === 0) return [edge];
  const pieces: IInterval[] = [];
  let lo: number = edge.lo;
  for (const part of [...covered].sort(
    (left: IInterval, right: IInterval): number => left.lo - right.lo,
  )) {
    if (part.lo > lo) pieces.push({ lo, hi: Math.min(part.lo, edge.hi) });
    lo = Math.max(lo, part.hi);
  }
  if (lo < edge.hi) pieces.push({ lo, hi: edge.hi });
  return pieces.filter((piece: IInterval): boolean => piece.lo < piece.hi);
}

/*
 * The world point at one parameter of a line, at the cut height.
 */
function pointAt(line: ILine, s: number, height: number): IAutoMovieVector3 {
  return { x: line.x0 + s * line.dx, y: height, z: line.z0 + s * line.dz };
}

/*
 * The section of every shell triangle at a height.
 */
function shellSection(
  space: IAutoMovieBuiltSpace,
  height: number,
): builtSpaceSliceBoundary.ISegment[] {
  const shell: NonNullable<IAutoMovieBuiltSpace["shell"]> = space.shell!;
  const segments: builtSpaceSliceBoundary.ISegment[] = [];
  for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
    const corners: (IAutoMovieVector3 | undefined)[] = [0, 1, 2].map(
      (corner: number): IAutoMovieVector3 | undefined =>
        shell.vertices[shell.triangles[face + corner]!],
    );
    // A triple naming a missing vertex is dropped, as builtSpaceContainsPoint
    // drops it before its winding query.
    if (
      corners.some(
        (corner: IAutoMovieVector3 | undefined): boolean =>
          corner === undefined,
      )
    )
      continue;
    const points: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < 3; ++index) {
      const p: IAutoMovieVector3 = corners[index]!;
      const q: IAutoMovieVector3 = corners[(index + 1) % 3]!;
      const dp: number = p.y - height;
      const dq: number = q.y - height;
      if (dp === 0) points.push({ x: p.x, y: height, z: p.z });
      else if (dp * dq < 0) {
        const t: number = dp / (dp - dq);
        points.push({
          x: p.x + t * (q.x - p.x),
          y: height,
          z: p.z + t * (q.z - p.z),
        });
      }
    }
    // Three points on the cut are a triangle lying in it, which bounds
    // nothing across the cut.
    if (points.length === 1 || points.length === 2)
      segments.push({ from: points[0]!, to: points[points.length - 1]! });
  }
  return segments;
}
