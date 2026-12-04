import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IScale } from "./IScale";

export function of(scale: (station: number) => AutoMovieVector2Tuple): IScale | null {
  const carried: Partial<IScale> = scale as Partial<IScale>;
  return typeof carried.jet === "function" &&
    Array.isArray(carried.breaks) &&
    carried.constant !== undefined
    ? (scale as IScale)
    : null;
}
