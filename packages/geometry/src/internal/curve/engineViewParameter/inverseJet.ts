import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/**
 * First two derivatives of station in the selected coordinate.
 *
 * Includes the finite pole limit; `null` outside the square root's domain.
 */
export function inverseJet(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): [number, number] | null {
  if (parameter === undefined) return [1, 0];
  if (!Number.isFinite(station)) return null;
  if (parameter.type === "root") {
    const distance: number =
      parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station;
    if (distance < 0) return null;
    return [2 * Math.sqrt(distance), parameter.end === "bottom" ? 2 : -2];
  }
  const a: number = station - parameter.bottom;
  const b: number = parameter.top - station;
  if (a < 0 || b < 0) return null;
  return [Math.sqrt(a) * Math.sqrt(b), (b - a) / 2];
}
