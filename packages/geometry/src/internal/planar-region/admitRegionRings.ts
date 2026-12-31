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
  if (holes.length === 0) return { success: true, value: rings };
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
  const loopCount: number = loops.length;
  const minX: Float64Array = new Float64Array(loopCount);
  const maxX: Float64Array = new Float64Array(loopCount);
  const minY: Float64Array = new Float64Array(loopCount);
  const maxY: Float64Array = new Float64Array(loopCount);
  for (let r: number = 0; r < loopCount; ++r) {
    const loop: readonly IAutoMovieVector2[] = loops[r]!;
    let lx: number = Infinity;
    let hx: number = -Infinity;
    let ly: number = Infinity;
    let hy: number = -Infinity;
    for (let k: number = 0; k < loop.length; ++k) {
      const p: IAutoMovieVector2 = loop[k]!;
      if (p.x < lx) lx = p.x;
      if (p.x > hx) hx = p.x;
      if (p.y < ly) ly = p.y;
      if (p.y > hy) hy = p.y;
    }
    minX[r] = lx;
    maxX[r] = hx;
    minY[r] = ly;
    maxY[r] = hy;
  }

  // Sweep hole probes against hole bounding boxes in O(H log H + overlapping pairs)
  // while preserving exact (hole, other) rejection order.
  const candidatesByHole: (number[] | undefined)[] = new Array(loopCount);
  if (holes.length > 1) {
    const holeIndices: number[] = Array.from(
      { length: holes.length },
      (_, i: number): number => i + 1,
    );
    const probesByX: number[] = holeIndices
      .slice()
      .sort((a: number, b: number): number => loops[a]![0]!.x - loops[b]![0]!.x);
    const boxesByMinX: number[] = holeIndices
      .slice()
      .sort((a: number, b: number): number => minX[a]! - minX[b]!);
    const activeBoxes: number[] = [];
    let boxCursor: number = 0;
    for (let p: number = 0; p < probesByX.length; ++p) {
      const hole: number = probesByX[p]!;
      const probe: IAutoMovieVector2 = loops[hole]![0]!;
      const px: number = probe.x;
      const py: number = probe.y;
      while (boxCursor < boxesByMinX.length && minX[boxesByMinX[boxCursor]!]! <= px) {
        const boxHole: number = boxesByMinX[boxCursor++]!;
        if (maxX[boxHole]! >= px) activeBoxes.push(boxHole);
      }
      let write: number = 0;
      let list: number[] | undefined;
      for (let a: number = 0; a < activeBoxes.length; ++a) {
        const other: number = activeBoxes[a]!;
        if (maxX[other]! < px) continue;
        activeBoxes[write++] = other;
        if (other !== hole && py >= minY[other]! && py <= maxY[other]!) {
          list ??= [];
          list.push(other);
        }
      }
      activeBoxes.length = write;
      if (list !== undefined) {
        if (list.length > 1) list.sort((a: number, b: number): number => a - b);
        candidatesByHole[hole] = list;
      }
    }
  }

  const outerMinX: number = minX[0]!;
  const outerMaxX: number = maxX[0]!;
  const outerMinY: number = minY[0]!;
  const outerMaxY: number = maxY[0]!;
  for (let hole: number = 1; hole < loopCount; ++hole) {
    const probe: IAutoMovieVector2 = loops[hole]![0]!;
    if (
      probe.x < outerMinX ||
      probe.x > outerMaxX ||
      probe.y < outerMinY ||
      probe.y > outerMaxY ||
      placeInRing(probe, loops[0]!) < 0
    )
      return reject(hole, `${labels[hole]} must lie inside ${labels[0]}`);
    const candidates: readonly number[] | undefined = candidatesByHole[hole];
    if (candidates !== undefined) {
      for (let c: number = 0; c < candidates.length; ++c) {
        const other: number = candidates[c]!;
        if (placeInRing(probe, loops[other]!) > 0)
          return reject(
            hole,
            `${labels[hole]} must lie outside ${labels[other]}`,
          );
      }
    }
  }
  return { success: true, value: rings };
}
