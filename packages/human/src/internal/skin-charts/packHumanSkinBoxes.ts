/**
 * Pack boxes into a near-square container without overlap.
 *
 * Port of potpack (`mourner/potpack` as distributed with three 0.187,
 * `examples/jsm/libs/potpack.module.js`, ISC License). Equal heights keep
 * their input order, so one input always packs one way.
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

/*
 * ISC License
 *
 * Copyright (c) 2018, Mapbox
 *
 * Permission to use, copy, modify, and/or distribute this software for any purpose
 * with or without fee is hereby granted, provided that the above copyright notice
 * and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
 * FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
 * OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
 * TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
 * THIS SOFTWARE.
 */
