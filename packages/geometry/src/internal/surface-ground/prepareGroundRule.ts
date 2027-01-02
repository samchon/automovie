import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import type { IGradedGround } from "../graded-ground/IGradedGround";
import type { IGroundSlope } from "../graded-ground/IGroundSlope";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import type { IGroundRule } from "./IGroundRule";
import type { ILatticeCellResult } from "./ILatticeCellResult";
import { bilinearHeight } from "./bilinearHeight";
import { heightfieldNormal } from "./heightfieldNormal";
import { mixGroundHeight } from "./mixGroundHeight";
import { planeHeight } from "./planeHeight";
import { prepareHeightfieldSample } from "./prepareHeightfieldSample";
import { prepareLatticeCell } from "./prepareLatticeCell";
import { prepareLatticeWidth } from "./prepareLatticeWidth";
import { upwardNormal } from "./upwardNormal";

/**
 * Prepare one height rule for its height and its normal.
 */
export function prepareGroundRule(rule: IAutoMovieHeightRule): IGroundRule {
  if (rule.kind === "constant") {
    let snapshot: number | undefined;
    const height = (): number => (snapshot ??= rule.value);
    return {
      height,
      sample: (): IAutoMovieWorldGroundSample => ({
        height: height(),
        normal: { x: 0, y: 1, z: 0 },
      }),
    };
  }
  if (rule.kind === "plane") {
    const { originHeight, slopeX, slopeZ } = rule;
    function height(x: number, z: number): number {
      return planeHeight(originHeight, slopeX, slopeZ, x, z);
    }
    let normal: IAutoMovieVector3 | null | undefined;
    return {
      height,
      sample: (x: number, z: number, selected?: number): IAutoMovieWorldGroundSample => {
        if (normal === undefined) normal = upwardNormal(-slopeX, 1, -slopeZ);
        return {
          height: selected ?? height(x, z),
          normal: normal === null ? null : { ...normal },
        };
      },
    };
  }
  if (rule.kind === "graded") {
    const { at }: IGradedGround = prepareGradedGround(rule);
    function normal(slope: IGroundSlope): IAutoMovieVector3 | null {
      return slope.sides ? null : upwardNormal(-slope.x, 1, -slope.z);
    }
    return {
      height: (x: number, z: number): number => at(x, z).value,
      probe: (x, z) => {
        const slope: IGroundSlope = at(x, z);
        return { height: slope.value, normal: () => normal(slope) };
      },
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
        const slope: IGroundSlope = at(x, z);
        return {
          height: slope.value,
          normal: normal(slope),
        };
      },
    };
  }
  // Bilinear over the cell that contains the point's represented coordinates.
  const columnAt: (point: number) => ILatticeCellResult = prepareLatticeCell(
    rule.originX,
    rule.spacingX,
    rule.columns,
  );
  const rowAt: (point: number) => ILatticeCellResult = prepareLatticeCell(
    rule.originZ,
    rule.spacingZ,
    rule.rows,
  );
  const widthX: (point: number, index: number) => number = prepareLatticeWidth(
    rule.originX,
    rule.spacingX,
    rule.columns,
  );
  const widthZ: (point: number, index: number) => number = prepareLatticeWidth(
    rule.originZ,
    rule.spacingZ,
    rule.rows,
  );
  const stored: (column: number, row: number) => number =
    prepareHeightfieldSample(rule);
  function cornersOf(
    column: ILatticeCellResult,
    row: ILatticeCellResult,
  ): readonly [number, number, number, number] {
    return [
      stored(column.index, row.index),
      stored(column.index + 1, row.index),
      stored(column.index, row.index + 1),
      stored(column.index + 1, row.index + 1),
    ];
  }
  function rowHeight(column: ILatticeCellResult, row: number): number {
    if (column.fraction === 0) return stored(column.index, row);
    if (column.fraction === 1) return stored(column.index + 1, row);
    return mixGroundHeight(stored(column.index, row), stored(column.index + 1, row), column.fraction);
  }
  function probe(x: number, z: number) {
    const column: ILatticeCellResult = columnAt(x);
    const row: ILatticeCellResult = rowAt(z);
    const corners = cornersOf(column, row);
    return {
      height: bilinearHeight(corners, column, row),
      normal: (): IAutoMovieVector3 | null => heightfieldNormal(
        corners,
        column.fraction,
        row.fraction,
        widthX(x, column.index),
        widthZ(z, row.index),
      ),
    };
  }
  return {
    probe,
    height: (x: number, z: number): number => {
      const column: ILatticeCellResult = columnAt(x);
      const row: ILatticeCellResult = rowAt(z);
      if (row.fraction === 0) return rowHeight(column, row.index);
      if (row.fraction === 1) return rowHeight(column, row.index + 1);
      return mixGroundHeight(rowHeight(column, row.index), rowHeight(column, row.index + 1), row.fraction);
    },
    sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
      const hit = probe(x, z);
      return { height: hit.height, normal: hit.normal() };
    },
  };
}
