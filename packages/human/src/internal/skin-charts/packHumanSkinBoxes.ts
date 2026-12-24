/**
 * Pack boxes into a near-square container without overlap.
 *
 * Equal heights keep their input order, so one input always packs one way.
 *
 * @reference potpack at 3f630b944b472aa8594387b991ea54e9b6e5a9c9 (ISC), index.js, ported;
 *   https://github.com/mapbox/potpack
 *
 * @param widths Box widths.
 * @param heights Box heights, one per width.
 * @param places Receives the left and top of each box, two per box.
 * @returns The container's width and height.
 */
export function packHumanSkinBoxes(
  widths: ArrayLike<number>,
  heights: ArrayLike<number>,
  places: Float64Array,
): [width: number, height: number] {
  let area: number = 0;
  let widest: number = 0;
  for (let i: number = 0; i < widths.length; ++i) {
    area += widths[i]! * heights[i]!;
    widest = Math.max(widest, widths[i]!);
  }
  const order: number[] = Array.from(
    { length: widths.length },
    (_: unknown, i: number): number => i,
  );
  order.sort(
    (a: number, b: number): number => heights[b]! - heights[a]! || a - b,
  );
  // Aim for a square container at slightly less than full use.
  const start: number = Math.max(Math.ceil(Math.sqrt(area / 0.95)), widest);
  const spaces: ISpace[] = [{ x: 0, y: 0, w: start, h: Infinity }];
  let width: number = 0;
  let height: number = 0;
  for (const box of order) {
    const w: number = widths[box]!;
    const h: number = heights[box]!;
    // Later spaces are smaller, so look through them first.
    for (let i: number = spaces.length - 1; i >= 0; --i) {
      const space: ISpace = spaces[i]!;
      if (w > space.w || h > space.h) continue;
      places[2 * box] = space.x;
      places[2 * box + 1] = space.y;
      height = Math.max(height, space.y + h);
      width = Math.max(width, space.x + w);
      if (w === space.w && h === space.h) {
        const last: ISpace = spaces.pop()!;
        if (i < spaces.length) spaces[i] = last;
      } else if (h === space.h) {
        space.x += w;
        space.w -= w;
      } else if (w === space.w) {
        space.y += h;
        space.h -= h;
      } else {
        spaces.push({ x: space.x + w, y: space.y, w: space.w - w, h });
        space.y += h;
        space.h -= h;
      }
      break;
    }
  }
  return [width, height];
}

/** One empty rectangle of the container. */
interface ISpace {
  x: number;
  y: number;
  w: number;
  h: number;
}
