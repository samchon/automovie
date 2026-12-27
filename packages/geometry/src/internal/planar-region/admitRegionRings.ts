import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { planarRounding } from "../planar-area/planarRounding";
import { findMeetingSides } from "../planar-outline/findMeetingSides";
import { placeInRing } from "../planar-outline/placeInRing";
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
  const sides = loops.flatMap((loop, ring) =>
    loop.map((from, edge) => ({
      ring,
      edge,
      from,
      to: loop[(edge + 1) % loop.length]!,
    })),
  );
  const met: readonly [number, number] | null = findMeetingSides(
    sides,
    planarRounding(loops.flat(), "x", "y"),
    (one, other) => sides[one]!.ring !== sides[other]!.ring,
  );
  if (met !== null) {
    const joined: IRegionCorner[][] | null = joinTouchingRings(rings);
    if (joined !== null) return { success: true, value: joined };
    const [one, other] = [sides[met[0]]!, sides[met[1]]!];
    return reject(
      other.ring,
      `${labels[one.ring]} and ${labels[other.ring]} touch or cross at edge ${one.edge} and edge ${other.edge}, and not in one corner alone`,
    );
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
