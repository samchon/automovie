import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Assume the fallback error of author-omitted derived-unit bounds (e.g. `m/s`, `deg/s`, `N`, `N·m`
 * where `staging.tolerance` states no matching unit) as a dimensionless relative share (`PART`) of
 * the greatest stated value. Always paired with a `missing` warning in `checkBounds`/`checkStatement`
 * instructing the author to state the tolerance explicitly.
 *
 * @param floor Declared staging distance tolerance used when all stated values are 0.
 */
export function assumeError(stated: readonly unknown[], floor: number): number {
  const greatest: number = Math.max(0, ...stated.map(sizeOf));
  return greatest === 0 ? floor : PART * greatest;
}

/**
 * Dimensionless 1% (`0.01`) relative fallback tolerance for omitted derived-unit bounds; scales
 * linearly with the stated bound magnitude across all units and scales without any fixed metre margin.
 */
const PART: number = 0.01;

function sizeOf(value: unknown): number {
  if (typeof value === "number") return Math.abs(value);
  return typeof value === "object" && value !== null
    ? Object.values(value).reduce(
        (sum: number, one: unknown): number => (typeof one === "number"
          ? AutoMovieGeometryMath.hypot(sum, one)
          : sum),
        0,
      )
    : 0;
}
