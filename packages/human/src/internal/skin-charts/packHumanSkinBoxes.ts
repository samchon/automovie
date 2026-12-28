/**
 * Pack boxes into a near-square container without overlap.
 *
 * Equal heights keep their input order, so one input always packs one way.
 *
 * @reference [potpack](https://github.com/mapbox/potpack): the packing, ported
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
  // A free rectangle narrower than every remaining chart can never fit.
  // Keep its slot number for swap removal, but skip it during searches.
  const minimum = new Float64Array(order.length + 1);
  minimum[order.length] = Infinity;
  for (let i: number = order.length - 1; i >= 0; --i)
    minimum[i] = Math.min(minimum[i + 1]!, widths[order[i]!]!);
  let length: number = 1;
  let newest: ISpace | undefined = {
    index: 0, previous: undefined, x: 0, y: 0, w: start, h: Infinity,
  };
  let width: number = 0;
  let height: number = 0;
  for (let j: number = 0; j < order.length; ++j) {
    const box: number = order[j]!;
    const w: number = widths[box]!;
    const h: number = heights[box]!;
    let newer: ISpace | undefined;
    for (let space: ISpace | undefined = newest; space; space = space.previous) {
      if (space.w < minimum[j]!) {
        if (newer) newer.previous = space.previous;
        else newest = space.previous;
        continue;
      }
      if (w > space.w || h > space.h) {
        newer = space;
        continue;
      }
      places[2 * box] = space.x;
      places[2 * box + 1] = space.y;
      height = Math.max(height, space.y + h);
      width = Math.max(width, space.x + w);
      if (w === space.w && h === space.h) {
        // Move the last logical slot here, even when it was discarded.
        if (newest!.index === --length) {
          const last: ISpace = newest!;
          newest = last.previous;
          space.x = last.x;
          space.y = last.y;
          space.w = last.w;
          space.h = last.h;
        } else if (newer) newer.previous = space.previous;
        else newest = space.previous;
      } else if (h === space.h) {
        space.x += w;
        space.w -= w;
      } else if (w === space.w) {
        space.y += h;
        space.h -= h;
      } else {
        const remaining: number = space.w - w;
        if (remaining >= minimum[j + 1]!)
          newest = {
            index: length,
            previous: newest,
            x: space.x + w,
            y: space.y,
            w: remaining,
            h,
          };
        ++length;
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
  readonly index: number;
  previous: ISpace | undefined;
  x: number;
  y: number;
  w: number;
  h: number;
}
