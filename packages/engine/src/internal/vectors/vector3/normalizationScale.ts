import { extremeScale } from "./extremeScale";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The largest component magnitude when it lies outside `[2^-511, 2^511]`, or
 * zero otherwise. Inside that range the largest square is a normal binary64
 * number and the sum of three squares cannot overflow, so the plain formula
 * is safe; zero and non-finite vectors also return zero and take it.
 */
export function normalizationScale(a: IAutoMovieVector3): number {
  const largest: number = Math.max(
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(a.z),
  );
  return extremeScale(largest);
}
