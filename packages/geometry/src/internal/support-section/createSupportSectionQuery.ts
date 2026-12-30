import type {
  IAutoMovieCreateSupportSectionQuery,
  IAutoMovieSupportSectionVertex,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISupportSectionCorner } from "./ISupportSectionCorner";
import { groupSupportDirections } from "./groupSupportDirections";
import { supportCrossing } from "./supportCrossing";
import { sweepSupportSection } from "./sweepSupportSection";
import { weakDirectionPair } from "./weakDirectionPair";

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
            if (weakDirectionPair(normals[first]!, normals[second]!, minimumDirectionSine))
              return refuseGeometry(
                "surface",
                "weak-support-boundary: feasible plane pair is unresolved",
                { path: "$input.minimumDirectionSine", value: [first, second] },
              );
          }
      const [i, j]: [number, number] = pair;
      const a: readonly [number, number] = normals[i]!;
      const b: readonly [number, number] = normals[j]!;
      const crossing = supportCrossing(a, b, offsets[i]!, offsets[j]!);
      if (crossing === null)
        return refuseGeometry(
          "surface",
          "unresolved-support-intersection: a nonzero coordinate rounds to zero",
          { path: "$input.offsets", value: pair },
        );
      const [x, z] = crossing;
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
    // The sign of the shoelace sum decides admission. Neither the area
    // nor any individual product has to fit in a binary64 coordinate.
    const terms: [number, number][] = [];
    for (let i: number = 0; i < result.length; i++) {
      const a: [number, number] = result[i]!.point;
      const b: [number, number] = result[(i + 1) % result.length]!.point;
      terms.push([a[0], b[1]], [-a[1], b[0]]);
    }
    const area = binary64SumProductsSign(terms);
    if (area !== 1)
      return refuseGeometry("surface", "unsupported-support-section: unresolved signed area", {
        path: "$input.offsets",
        value: area,
      });
    // The sweep's order is exact; only the first corner is chosen here, as the
    // one at the lowest angle about the centre.
    let start = 0, lowest = Infinity;
    for (let i = 0; i < result.length; ++i) {
      const point = result[i]!.point;
      const angle = atan2Binary64(point[1] - centre[1], point[0] - centre[0]);
      if (angle < lowest) {
        lowest = angle;
        start = i;
      }
    }
    return {
      success: true,
      value: [...result.slice(start), ...result.slice(0, start)],
    };
  };
}
