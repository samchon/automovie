import type {
  IAutoMovieModelOutlineMirror,
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Write out the half that the mirror at the end of an outline stands for. An outline
 * without one is returned as it is.
 *
 * The image runs the other way, so an arc begins at the image of its end. An entry at
 * either end that is its own image stands once.
 */
export function mirrorOutline(
  items: readonly IAutoMovieModelOutlinePoint[],
): readonly IAutoMovieModelOutlinePoint[] {
  const last: number = items.length - 1;
  const at: number = items.findIndex(isMirror);
  if (at < 0) return items;
  if (at < last)
    throw new RangeError("The mirror of an outline is its last entry");
  const mirror: IAutoMovieModelOutlinePoint = items[last]!;
  if (!isMirror(mirror)) return items;
  const { across, at: line = 0 }: IAutoMovieModelOutlineMirror = mirror;
  const half: readonly IAutoMovieModelOutlinePoint[] = items.slice(0, last);
  const own: number = weldDistance(Math.max(Math.abs(line), ...half.flatMap((
    item,
  ) => {
    const point: IAutoMovieVector2 | null = placeOf(item);
    return point ? [Math.abs(point.x), Math.abs(point.y)] : [];
  })));
  return [
    ...half,
    ...half.filter((item, i) => !((i === 0 || i === last - 1) && isOwn(item))).map(image).reverse(),
  ];

  function image(
    item: IAutoMovieModelOutlinePoint,
  ): IAutoMovieModelOutlinePoint {
    if ("center" in item)
      return { ...item, center: reflect(item.center), from: turn(item.to), to: turn(item.from) };
    if ("x" in item) return reflect(item);
    if ("bow" in item)
      return { ...item, bow: { ...item.bow, [across]: 0 - item.bow[across] } };
    throw new RangeError("Resolve the outline anchor before construction");
  }

  function reflect(point: IAutoMovieVector2): IAutoMovieVector2 {
    return { ...point, [across]: 2 * line - point[across] };
  }

  /** The image of a direction, degrees from `+X`. */
  function turn(angle: number): number {
    return (across === "x" ? 180 : 0) - angle;
  }

  /** Whether an entry, read the other way, is its own image. */
  function isOwn(item: IAutoMovieModelOutlinePoint): boolean {
    if ("bow" in item) return item.bow[across] === 0;
    const point: IAutoMovieVector2 | null = placeOf(item);
    return point !== null && Math.abs(point[across] - line) <= own &&
      (!("center" in item) || (item.from - turn(item.to)) % 360 === 0);
  }
}

function isMirror(
  item: IAutoMovieModelOutlinePoint,
): item is IAutoMovieModelOutlineMirror {
  return "across" in item;
}

function placeOf(item: IAutoMovieModelOutlinePoint): IAutoMovieVector2 | null {
  return "center" in item ? item.center : "x" in item ? item : null;
}
