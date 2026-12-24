import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { segmentsMeet } from "../planar-outline/segmentsMeet";
import type { IRegionCorner } from "./IRegionCorner";
import { joinTouchingRings } from "./joinTouchingRings";
import { planarRingFailure } from "./planarRingFailure";

/**
 * Admit a region and give its rings, the outer one first, or name its first
 * defect: a defective ring, two rings that cross, share a side or part the
 * region where they touch, a hole outside the outer ring or a hole inside
 * another.
 *
 * A ring may touch another in one corner. Both rings then have that corner,
 * which is put into a side where it had none.
 */
export function admitRegionRings(
  region: IAutoMoviePlanarRegion,
  label: string,
): IAutoMovieResult<IRegionCorner[][], IAutoMovieGeometryError, null> {
  const holes: ReadonlyArray<readonly IAutoMovieVector2[]> =
    region.holes ?? [];
  const labels: string[] = [
    `${label} outer ring`,
    ...holes.map(
      (_hole: readonly IAutoMovieVector2[], index: number): string =>
        `${label} hole[${index}]`,
    ),
  ];
  const loops: ReadonlyArray<readonly IAutoMovieVector2[]> = [
    region.outer,
    ...holes,
  ];
  function reject(
    index: number,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return refuseGeometry("mesh", reason, {
      path: index === 0 ? "$input.outer" : `$input.holes[${index - 1}]`,
      value: loops[index],
    });
  }
  for (let index: number = 0; index < loops.length; ++index) {
    const failure: string | null = planarRingFailure(
      loops[index]!,
      labels[index]!,
    );
    if (failure !== null) return reject(index, failure);
  }
  let source: number = 0;
  const rings: IRegionCorner[][] = loops.map(
    (loop: readonly IAutoMovieVector2[]): IRegionCorner[] =>
      loop.map(
        ({ x, y }: IAutoMovieVector2): IRegionCorner => ({
          x,
          y,
          source: source++,
        }),
      ),
  );
  const rounding: number = planarRounding(loops.flat(), "x", "y");
  for (let left: number = 0; left + 1 < loops.length; ++left)
    for (let right: number = left + 1; right < loops.length; ++right) {
      const one: readonly IAutoMovieVector2[] = loops[left]!;
      const other: readonly IAutoMovieVector2[] = loops[right]!;
      for (let a: number = 0; a < one.length; ++a)
        for (let b: number = 0; b < other.length; ++b)
          if (
            segmentsMeet(
              one[a]!,
              one[(a + 1) % one.length]!,
              other[b]!,
              other[(b + 1) % other.length]!,
              rounding,
            ) !== null
          ) {
            const joined: IRegionCorner[][] | null = joinTouchingRings(rings);
            return joined === null
              ? reject(right, `${labels[left]} and ${labels[right]} touch or cross at edge ${a} and edge ${b}, and not in one corner alone`)
              : { success: true, value: joined };
          }
    }
  for (let hole: number = 1; hole < loops.length; ++hole) {
    const probe: IAutoMovieVector2 = loops[hole]![0]!;
    if (placeInRing(probe, loops[0]!) < 0)
      return reject(hole, `${labels[hole]} must lie inside ${labels[0]}`);
    for (let other: number = 1; other < loops.length; ++other)
      if (other !== hole && placeInRing(probe, loops[other]!) > 0)
        return reject(hole, `${labels[hole]} must lie outside ${labels[other]}`);
  }
  return { success: true, value: rings };
}
