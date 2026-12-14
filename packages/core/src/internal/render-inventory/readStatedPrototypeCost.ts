import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

/**
 * Read one stated prototype cost, refusing a value no renderer could hold.
 *
 * A negative vertex count is an authoring or adapter mistake, and
 * multiplying one by ten thousand instances would put a fabricated number into
 * the one report that exists to hold real ones.
 */
export function readStatedPrototypeCost(
  cost: IAutoMovieRenderPrototypeCost | null,
  cited: string,
): IAutoMovieRenderPrototypeCost | null {
  if (cost === null) return null;
  for (const [field, value] of [
    ["vertices", cost.vertices],
    ["triangles", cost.triangles],
  ] as const)
    if (value < 0)
      throw new Error(
        `render inventory cannot measure ${cited} prototype: ${field} must be at or above zero, but was ${value}`,
      );
  return cost;
}
