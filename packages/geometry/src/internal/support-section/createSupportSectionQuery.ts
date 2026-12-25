import type {
  IAutoMovieCreateSupportSectionQuery,
  IAutoMovieSupportSectionVertex,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISupportSectionCorner } from "./ISupportSectionCorner";
import { directionTurn } from "./directionTurn";
import { groupSupportDirections } from "./groupSupportDirections";
import { sweepSupportSection } from "./sweepSupportSection";

/**
 * Prepare the sections of one set of plane directions. The directions are sorted
 * once; each query sweeps over them with its own offsets.
 */
export function createSupportSectionQuery(
  input: IAutoMovieCreateSupportSectionQuery.IInput,
): IAutoMovieCreateSupportSectionQuery.Query {
  const normals: [number, number][] = input.normals.map(
    (normal: readonly [number, number]): [number, number] => [
      normal[0],
      normal[1],
    ],
  );
  const minimumDirectionSine: number | undefined = input.minimumDirectionSine;
  const groups: number[][] = groupSupportDirections(normals);
  return (offsets) => {
    if (offsets.length !== normals.length)
      return refuseGeometry("surface", "invalid-support-offsets: each plane needs one offset", {
        path: "$input.offsets",
        value: offsets,
      });
    // The determinants of three lines need headroom above their terms.
    const greatest: number = offsets.reduce(
      (most: number, offset: number): number => Math.max(most, Math.abs(offset)),
      0,
    );
    if (greatest > Number.MAX_VALUE / 64)
      return refuseGeometry(
        "surface",
        "overflowed-support-intersection: chart exceeds binary64 coordinates",
        { path: "$input.offsets", value: greatest },
      );
    const corners: ISupportSectionCorner[] | null = sweepSupportSection(
      groups,
      normals,
      offsets,
    );
    if (corners === null)
      return refuseGeometry(
        "surface",
        "unsupported-support-section: positive-area polygon required",
        { path: "$input.offsets", value: offsets },
      );
    const result: IAutoMovieSupportSectionVertex[] = [];
    for (const { pair, tight } of corners) {
      if (minimumDirectionSine !== undefined)
        for (const [at, first] of tight.entries())
          for (const second of tight.slice(at + 1)) {
            const sine: number = Math.abs(
              directionTurn(normals[first]!, normals[second]!),
            );
            if (sine !== 0 && sine < minimumDirectionSine)
              return refuseGeometry(
                "surface",
                "weak-support-boundary: feasible plane pair is unresolved",
                { path: "$input.minimumDirectionSine", value: [first, second] },
              );
          }
      const [i, j]: [number, number] = pair;
      const a: readonly [number, number] = normals[i]!;
      const b: readonly [number, number] = normals[j]!;
      const determinant: number = directionTurn(a, b);
      const x: number = (offsets[i]! * b[1] - a[1] * offsets[j]!) / determinant;
      const z: number = (a[0] * offsets[j]! - offsets[i]! * b[0]) / determinant;
      // A near-parallel pair's tiny determinant can overflow its quotient.
      if (overflowsBinary64(x) || overflowsBinary64(z))
        return refuseGeometry(
          "surface",
          "overflowed-support-intersection: chart exceeds binary64 coordinates",
          { path: "$input.offsets", value: pair },
        );
      result.push({ pair, tight, point: [x, z] });
    }
    const centre: [number, number] = result.reduce(
      (
        sum: [number, number],
        vertex: IAutoMovieSupportSectionVertex,
      ): [number, number] => [
        sum[0] + vertex.point[0] / result.length,
        sum[1] + vertex.point[1] / result.length,
      ],
      [0, 0],
    );
    let area: number = 0;
    for (let i: number = 0; i < result.length; i++) {
      const a: [number, number] = result[i]!.point;
      const b: [number, number] = result[(i + 1) % result.length]!.point;
      area +=
        (a[0] - centre[0]) * (b[1] - centre[1]) -
        (a[1] - centre[1]) * (b[0] - centre[0]);
    }
    if (area <= 0 || overflowsBinary64(area))
      return refuseGeometry("surface", "unsupported-support-section: unresolved signed area", {
        path: "$input.offsets",
        value: area,
      });
    // The sweep's order is exact; only the first corner is chosen here, as the
    // one at the lowest angle about the centre.
    const angles: number[] = result.map(({ point }): number =>
      atan2Binary64(point[1] - centre[1], point[0] - centre[0]),
    );
    const start: number = angles.indexOf(Math.min(...angles));
    return {
      success: true,
      value: [...result.slice(start), ...result.slice(0, start)],
    };
  };
}
