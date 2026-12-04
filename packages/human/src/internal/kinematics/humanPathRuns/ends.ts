import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { V3 } from "./V3";
import { length } from "./length";
import { nearest } from "./nearest";

export function ends(axis: IAutoMovieViewAxis.IAxis, centres: readonly V3[]): number[] {
  const total: number = length(centres);
  const out: number[] = centres.map((c: V3, k: number): number =>
    k === 0 ? 0 : k === centres.length - 1 ? total : nearest(axis, total, c),
  );
  if (!out.every((s: number, k: number): boolean => k === 0 || s > out[k - 1]!))
    throw new Error("path run ends must increase");
  return out;
}
