import type { IAutoMovieNumberDrawn } from "@automovie/interface";

/**
 * Whether two staging numbers are the same unkeyed `drawn` specification.
 *
 * When a bound states equal `least` and `most` using one unkeyed draw (such as an exact
 * duration), both fields represent one drawn value rather than two independent draws.
 */
export function isSameUnkeyedDraw(
  first: unknown,
  second: unknown,
): second is IAutoMovieNumberDrawn {
  if (
    first === null ||
    second === null ||
    typeof first !== "object" ||
    typeof second !== "object"
  )
    return false;
  const a = first as Partial<IAutoMovieNumberDrawn>;
  const b = second as Partial<IAutoMovieNumberDrawn>;
  return (
    a.type === "drawn" &&
    b.type === "drawn" &&
    a.key === undefined &&
    b.key === undefined &&
    a.law === b.law &&
    a.mean === b.mean &&
    a.deviation === b.deviation &&
    a.most === b.most &&
    a.per === b.per &&
    a.seed === b.seed
  );
}
