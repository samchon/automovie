import type { IAutoMovieMesh } from "@automovie/interface";

import { prepareHumanTriangleRanges } from "../skin-charts/prepareHumanTriangleRanges";

/**
 * Limit brow and lash searches to the skin blocks that reach their heights.
 * A triangle can cross the strip even when all its vertices fall outside it.
 *
 * @param mesh Immutable skin of both eyes, in metres.
 * @returns A reader over a closed height interval in metres. With no brows
 *   or lashes the reader never builds the index.
 */
export function prepareHumanEyeRanges(
  mesh: IAutoMovieMesh,
): (low: number, high: number) => (readonly [number, number])[] {
  let query: ReturnType<typeof prepareHumanTriangleRanges> | undefined;
  return (low, high) => {
    query ??= prepareHumanTriangleRanges(mesh.positions, mesh.indices!);
    return query((bounds: Float64Array, base: number): boolean =>
      bounds[base + 4]! >= low && bounds[base + 1]! <= high);
  };
}
