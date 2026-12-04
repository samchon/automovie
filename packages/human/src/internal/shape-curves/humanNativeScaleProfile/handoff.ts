import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IJet } from "./IJet";
import type { IScale } from "./IScale";
import { smooth } from "./smooth";
import { weight } from "./weight";

export function handoff(
  before: IScale,
  after: IScale,
  start: number,
  end: number,
): IScale {
  if (end <= start)
    throw new Error("scale handoff needs an increasing interval");
  const length: number = end - start;
  function read(station: number): AutoMovieVector2Tuple {
    const b: AutoMovieVector2Tuple = before(station);
    const a: AutoMovieVector2Tuple = after(station);
    const h: number = smooth((station - start) / length);
    return [b[0] + h * (a[0] - b[0]), b[1] + h * (a[1] - b[1])];
  }
  function jet(station: number): IJet {
    const b: IJet = before.jet(station);
    const a: IJet = after.jet(station);
    const [w, w1, w2]: [number, number, number] = weight(
      (station - start) / length,
      length,
    );
    function order(k: 0 | 1): [number, number, number] {
      const d: number = a.value[k] - b.value[k];
      const d1: number = a.first[k] - b.first[k];
      const d2: number = a.second[k] - b.second[k];
      return [
        b.value[k] + w * d,
        b.first[k] + w1 * d + w * d1,
        b.second[k] + w2 * d + 2 * w1 * d1 + w * d2,
      ];
    }
    const [u, v]: [number, number, number][] = [order(0), order(1)];
    return {
      value: [u![0], v![0]],
      first: [u![1], v![1]],
      second: [u![2], v![2]],
    };
  }
  const held: AutoMovieVector2Tuple | null = before.constant;
  const reached: AutoMovieVector2Tuple | null = after.constant;
  const constant: AutoMovieVector2Tuple | null =
    held !== null &&
    reached !== null &&
    held[0] === reached[0] &&
    held[1] === reached[1]
      ? [held[0], held[1]]
      : null;
  return Object.assign(read, {
    jet,
    breaks: [...new Set([...before.breaks, ...after.breaks, start, end])].sort(
      (x: number, y: number): number => x - y,
    ),
    constant,
  });
}
