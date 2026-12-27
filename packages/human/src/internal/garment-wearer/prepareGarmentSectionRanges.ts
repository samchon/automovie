import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanTriangleRanges } from "../skin-charts/prepareHumanTriangleRanges";

/**
 * Bound contiguous blocks of triangles without changing their winding or
 * visitation order. The boxes know no direction, so one tree serves every
 * plane across the same skin.
 *
 * A reader states how it computes the height of a place over its plane, and is
 * asked with the lowest and the highest corner of a box. Rounding keeps the
 * order of sums and products, so no vertex of a block leaves these two heights
 * and the reader's own rule for a vertex on the plane holds for a block.
 */
export function prepareGarmentSectionRanges(
  positions: ArrayLike<number>,
  indices: Uint32Array,
): (
  up: IAutoMovieVector3,
  height: (x: number, y: number, z: number) => number,
  meets: (low: number, high: number) => boolean,
) => (readonly [start: number, stop: number])[] {
  const query: ReturnType<typeof prepareHumanTriangleRanges> = prepareHumanTriangleRanges(
    positions,
    indices,
  );
  return (up, height, meets) => {
    const x: number = up.x < 0 ? 3 : 0;
    const y: number = up.y < 0 ? 3 : 0;
    const z: number = up.z < 0 ? 3 : 0;
    return query((bounds: Float64Array, base: number): boolean =>
      meets(
        height(bounds[base + x]!, bounds[base + 1 + y]!, bounds[base + 2 + z]!),
        height(
          bounds[base + 3 - x]!,
          bounds[base + 4 - y]!,
          bounds[base + 5 - z]!,
        ),
      ),
    );
  };
}
