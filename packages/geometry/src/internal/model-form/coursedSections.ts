import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ICourseLine } from "./ICourseLine";
import type { ICoursedSections } from "./ICoursedSections";
import { readCourse } from "./readCourse";
import { sectionLayout } from "./sectionLayout";

/**
 * The sections of an outline along its course, corner by corner, and the faces they share.
 *
 * @param cuts Straight lengths of each piece; what the outline needs when absent.
 */
export function coursedSections(
  shape: Parameters<typeof sectionLayout>[0],
  course: IAutoMovieModelShapeExtrusion.ICourse,
  cuts?: readonly number[],
  tell?: (field: string, reason: string) => void,
): ICoursedSections {
  const line: ICourseLine = readCourse(course);
  const { pieces } = line;
  const sizes: readonly ISize[] = (course.stations ?? [{ at: 0, scale: 1 }])
    .map(({ at, scale }): ISize => {
      if (!(at >= 0 && at <= pieces.length))
        throw new RangeError(`A station lies between 0 and ${pieces.length}`);
      const by: IAutoMovieVector2 = typeof scale === "number" ? { x: scale, y: scale } : scale;
      if (!(by.x >= 0 && by.y >= 0))
        throw new RangeError("The scale of a station is 0 or more");
      const piece: number = Math.min(Math.floor(at), pieces.length - 1);
      const { start, end } = pieces[piece]!;
      const share: number = at - piece;
      return { at, way: share === 1 ? end : start + (end - start) * share, by };
    });
  if (
    !sizes.length ||
    sizes.some(({ at }, i) => i > 0 && at <= sizes[i - 1]!.at)
  )
    throw new RangeError("The stations of a course follow each other");
  const first: IAutoMovieVector2 = sizes[0]!.by;
  const last: IAutoMovieVector2 = sizes.at(-1)!.by;
  if (line.closed && (first.x !== last.x || first.y !== last.y))
    throw new RangeError("A closed course starts and ends at one scale");
  const most: IAutoMovieVector2 = {
    x: Math.max(...sizes.map(({ by }) => by.x)),
    y: Math.max(...sizes.map(({ by }) => by.y)),
  };
  const layout: ReturnType<typeof sectionLayout> = sectionLayout(
    shape,
    most,
    tell,
  );
  // Reuse the previous section's scaled/offset corners whenever the exact size repeats.
  let lastSizeX: number | undefined;
  let lastSizeY: number | undefined;
  let lastCorners: readonly IAutoMovieVector2[] | undefined;
  const cornersAt = (by: IAutoMovieVector2): readonly IAutoMovieVector2[] => {
    const sx: number = by.x;
    const sy: number = by.y;
    if (lastCorners !== undefined && sx === lastSizeX && sy === lastSizeY)
      return lastCorners;
    const built: readonly IAutoMovieVector2[] = layout.corners({ x: sx, y: sy });
    lastSizeX = sx;
    lastSizeY = sy;
    lastCorners = built;
    return built;
  };
  const lengths: readonly number[] = cuts ?? line.cuts(cornersAt(most));
  const places: ICoursedSections.ISection[] = [];
  let wayCursor: number = 0;
  const sizeAtCursor = (way: number): IAutoMovieVector2 => {
    while (wayCursor < sizes.length && sizes[wayCursor]!.way < way) ++wayCursor;
    if (wayCursor === sizes.length) return sizes[wayCursor - 1]!.by;
    const b: ISize = sizes[wayCursor]!;
    if (wayCursor === 0 || b.way === way) return b.by;
    const a: ISize = sizes[wayCursor - 1]!;
    const share: number = (way - a.way) / (b.way - a.way);
    return {
      x: a.by.x + (b.by.x - a.by.x) * share,
      y: a.by.y + (b.by.y - a.by.y) * share,
    };
  };
  const put = (piece: number, share: number, begins: boolean = false): void => {
    const { start, end, at } = pieces[piece]!;
    const way: number = share === 1 ? end : start + (end - start) * share;
    const { centre, locate } = at(share);
    places.push({
      way,
      centre,
      points: cornersAt(sizeAtCursor(way)).map(locate),
      begins,
    });
  };
  put(0, 0, true);
  const reuseClosing: boolean = line.closed && !pieces.at(-1)!.turnsBack;
  let stationCursor: number = 0;
  for (let i: number = 0; i < lengths.length; ++i) {
    const count: number = lengths[i]!;
    if (i > 0 && pieces[i - 1]!.turnsBack) put(i, 0, true);
    while (stationCursor < sizes.length && sizes[stationCursor]!.at <= i)
      ++stationCursor;
    const breaks: number[] = [0];
    while (stationCursor < sizes.length && sizes[stationCursor]!.at < i + 1) {
      breaks.push(sizes[stationCursor]!.at - i);
      ++stationCursor;
    }
    breaks.push(1);
    const lastPiece: boolean = i === lengths.length - 1;
    for (let k: number = 1; k < breaks.length; ++k) {
      const from: number = breaks[k - 1]!;
      const to: number = breaks[k]!;
      // A share that divides the piece must not gain a length by rounding.
      const parts: number = Math.max(
        1,
        Math.ceil(count * (to - from) * (1 - 4 * Number.EPSILON)),
      );
      for (let j: number = 1; j <= parts; ++j) {
        const share: number = j === parts ? to : from + (to - from) * (j / parts);
        if (reuseClosing && lastPiece && k === breaks.length - 1 && j === parts) {
          places.push({ ...places[0]!, way: line.length, begins: false });
        } else {
          put(i, share);
        }
      }
    }
  }
  return {
    sections: places,
    faces: layout.faces,
    ...(layout.bind && { bind: layout.bind }),
    line,
    cuts: lengths,
  };
}

/** The size a station states, by its way along the course. */
interface ISize {
  readonly at: number;
  readonly way: number;
  readonly by: IAutoMovieVector2;
}
