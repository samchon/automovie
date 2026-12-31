import type { IAutoMovieHeightRule, IAutoMovieVector2 } from "@automovie/interface";

import { polygonShortestEdge } from "../planar-outline/polygonShortestEdge";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import type { ILatticeCellResult } from "../surface-ground/ILatticeCellResult";
import { prepareHeightfieldSample } from "../surface-ground/prepareHeightfieldSample";
import { prepareLatticeCell } from "../surface-ground/prepareLatticeCell";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";

/**
 * Prepare how the normal of a ground turns with the place.
 *
 * With `N = (-hx, 1, -hz)` over its length `L` as the normal, its change is that of `N` without the
 * part along the normal, over `L`. The change of the climb is 0 for a level and a plane, and the twist
 * of the cell for a height grid. A relief gives its climb exactly and not how that changes. It is read
 * over a small step to both sides, and the smaller change counts, because across the border of a bed
 * or of its verge the climb changes at once.
 */
export function prepareGroundBend(
  rule: IAutoMovieHeightRule,
  sample: IGroundRule["sample"],
): ISurfaceLineBody["bend"] {
  const change: (x: number, z: number) => Change = prepareChange();
  return ({ x, z }, normal) => {
    const [xx, xz, zz]: Change = change(x, z);
    const bend: Float64Array = new Float64Array(9);
    for (const [column, dx, dz] of [
      [0, -xx, -xz],
      [2, -xz, -zz],
    ] as const) {
      const along: number = normal.x * dx + normal.z * dz;
      bend[column] = (dx - normal.x * along) * normal.y;
      bend[3 + column] = -normal.y * along * normal.y;
      bend[6 + column] = (dz - normal.z * along) * normal.y;
    }
    return bend;
  };

  function prepareChange(): (x: number, z: number) => Change {
    if (rule.kind === "constant" || rule.kind === "plane")
      return () => [0, 0, 0];
    if (rule.kind === "graded") return prepareRelief(rule);
    const { originX, spacingX, columns, originZ, spacingZ, rows } = rule;
    const [columnAt, rowAt] = [
      prepareLatticeCell(originX, spacingX, columns),
      prepareLatticeCell(originZ, spacingZ, rows),
    ];
    const stored: (column: number, row: number) => number = prepareHeightfieldSample(
      rule,
    );
    return (x, z) => {
      // Beyond the grid the height of its edge goes on, which has no twist.
      if (
        x < originX ||
        x > originX + (columns -
        1) * spacingX ||
        z < originZ ||
        z > originZ + (rows -
        1) * spacingZ
      )
        return [0, 0, 0];
      const [{ index: column }, { index: row }]: readonly [ILatticeCellResult, ILatticeCellResult] = [
        columnAt(x),
        rowAt(z),
      ];
      const twist: number = stored(column, row) - stored(column + 1, row) - stored(column, row + 1) +
        stored(column + 1, row + 1);
      return [0, twist / (spacingX * spacingZ), 0];
    };
  }

  function prepareRelief(
    { extent, relief, beds }: IAutoMovieHeightRule.IGraded,
  ): (
    x: number,
    z: number,
  ) => Change {
    let finest: number = Math.min(extent.width, extent.depth);
    if (relief.kind === "noise")
      for (
      let octave: number = 0, cell: number = relief.wavelength;
      octave < relief.octaves;
      ++octave, cell /= 2
    )
      finest = Math.min(finest, cell);
    for (const { polygon } of beds) {
      // A corner stated twice in a row is no side.
      const ring: readonly IAutoMovieVector2[] = polygon.flatMap(({ x, z }, corner) => {
        const next: IAutoMovieHeightRule.IBedCorner = polygon[(corner + 1) % polygon.length]!;
        return next.x === x && next.z === z ? [] : [{ x, y: z }];
      });
      finest = Math.min(finest, polygonShortestEdge(ring));
    }
    const step: number = STEP * finest;
    return (x, z) => {
      const [here, right, left, far, near] = [
        climb(x, z),
        climb(x + step, z),
        climb(x - step, z),
        climb(x, z + step),
        climb(x, z - step),
      ];
      const alongX: readonly [number, number] = lesser(
        rate(right, here, x + step - x),
        rate(here, left, x - (x - step)),
      );
      const alongZ: readonly [number, number] = lesser(
        rate(far, here, z + step - z),
        rate(here, near, z - (z - step)),
      );
      return [alongX[0], (alongX[1] + alongZ[0]) / 2, alongZ[1]];
    };
  }

  function climb(x: number, z: number): readonly [number, number] {
    const { normal } = sample(x, z);
    return normal === null
      ? [0, 0]
      : [-normal.x / normal.y, -normal.z / normal.y];
  }
  function rate(
    to: readonly [number, number],
    from: readonly [number, number],
    way: number,
  ): readonly [number, number] {
    return [(to[0] - from[0]) / way, (to[1] - from[1]) / way];
  }
  function lesser(
    one: readonly [number, number],
    two: readonly [number, number],
  ): readonly [number, number] {
    return one[0] * one[0] + one[1] * one[1] <= two[0] * two[0] + two[1] * two[1]
      ? one
      : two;
  }
}

/** Share of the finest detail of a relief over which the change of its climb is read. */
const STEP: number = 1e-5;

/** The change of the climb with the place: along X for each metre of X, of Z, and along Z for each metre of Z. */
type Change = readonly [xx: number, xz: number, zz: number];
