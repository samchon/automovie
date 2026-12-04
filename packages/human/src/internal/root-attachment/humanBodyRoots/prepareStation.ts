import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { wrap } from "./wrap";

export function prepareStation(
  loop: IAutoMovieHumanBodyRoots.StationLoop,
): (t: number) => number {
  const sorted: [number, number][] = loop
    .map((p: [number, number]): [number, number] => [wrap(p[1]), p[0]])
    .sort((a, b): number => a[0] - b[0]);
  return (t: number): number => {
    const x: number = wrap(t);
    let k: number = sorted.findIndex((p): boolean => p[0] > x);
    if (k < 0) k = 0;
    const b: [number, number] = sorted[k]!;
    const a: [number, number] = sorted[(k - 1 + sorted.length) % sorted.length]!;
    let span: number = b[0] - a[0];
    let off: number = x - a[0];
    if (span <= 0) span += 2 * Math.PI;
    if (off < 0) off += 2 * Math.PI;
    return a[1] + (b[1] - a[1]) * (span > 0 ? off / span : 0);
  };
}
