import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGradedGround } from "../graded-ground/IGradedGround";
import type { IGroundBed } from "../graded-ground/IGroundBed";
import type { IGroundSlope } from "../graded-ground/IGroundSlope";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { weldDistance } from "../mesh-topology/weldDistance";
import { squareOf } from "../scalar-arithmetic/squareOf";
import { prepareHeightfieldSample } from "../surface-ground/prepareHeightfieldSample";
import type { IGroundRange } from "./IGroundRange";

/**
 * Prepare the bounds of the height and the climb of a ground over any rectangle.
 *
 * - A level and a plane have one climb.
 * - Over a cell of a height grid the climb along each axis lies between those of its two sides, and it
 *   turns by the twist of the cell. Beyond the grid the height of its edge goes on.
 * - The climb of a relief changes by no more than its greatest bend for each metre. A bed has the climb
 *   of its plane, and the verge that runs away from it nowhere climbs faster than its rate.
 */
export function prepareGroundRange(rule: IAutoMovieHeightRule): RangeReader {
  if (rule.kind === "constant")
    return () => ({ height: [rule.value, rule.value], x: [0, 0], z: [0, 0], bend: 0 });
  if (rule.kind === "plane") {
    const { originHeight, slopeX, slopeZ } = rule;
    return ([left, back], [right, front]) => {
      const heights: readonly number[] = [left, right].flatMap((x) =>
        [back, front].map((z) => originHeight + slopeX * x + slopeZ * z),
      );
      return {
        height: rangeOf(heights),
        x: [slopeX, slopeX],
        z: [slopeZ, slopeZ],
        bend: 0,
      };
    };
  }
  return rule.kind === "graded"
    ? prepareGraded(prepareGradedGround(rule))
    : prepareLattice(rule);
}

/** Reads what a ground does over a rectangle of the plan. */
type RangeReader = (
  least: readonly [x: number, z: number],
  most: readonly [x: number, z: number],
) => IGroundRange;

function prepareLattice(rule: IAutoMovieHeightRule.IHeightfield): RangeReader {
  const { originX, spacingX, columns, originZ, spacingZ, rows } = rule;
  const stored: (column: number, row: number) => number = prepareHeightfieldSample(
    rule,
  );
  /** The first and the last cell that a stretch comes into, and whether it goes beyond the grid. */
  const cells = (
    least: number,
    most: number,
    origin: number,
    spacing: number,
    count: number,
  ): readonly [number, number, boolean] => {
    const [low, high]: readonly [number, number] = [
      (least - origin) / spacing,
      (most - origin) / spacing,
    ];
    // A border is read with both cells beside it, so that rounding loses none.
    const lap: number = weldDistance(
      (Math.abs(origin) + Math.max(Math.abs(least), Math.abs(most))) / Math.abs(spacing),
    );
    const clamp = (cell: number): number => Math.min(
      Math.max(Math.floor(cell), 0),
      count - 2,
    );
    return [
      clamp(low - lap),
      clamp(high + lap),
      low < lap || high > count - 1 - lap,
    ];
  };
  return ([left, back], [right, front]) => {
    const [firstColumn, lastColumn, besideX] = cells(
      left,
      right,
      originX,
      spacingX,
      columns,
    );
    const [firstRow, lastRow, besideZ] = cells(
      back,
      front,
      originZ,
      spacingZ,
      rows,
    );
    const heights: number[] = [];
    const climbsX: number[] = besideX ? [0] : [];
    const climbsZ: number[] = besideZ ? [0] : [];
    let twist: number = 0;
    for (let row: number = firstRow; row <= lastRow; ++row)
      for (let column: number = firstColumn; column <= lastColumn; ++column) {
        const [a, b, c, d]: readonly [number, number, number, number] = [
          stored(column, row),
          stored(column + 1, row),
          stored(column, row + 1),
          stored(column + 1, row + 1),
        ];
        heights.push(Math.min(a, b, c, d), Math.max(a, b, c, d));
        climbsX.push((b - a) / spacingX, (d - c) / spacingX);
        climbsZ.push((c - a) / spacingZ, (d - b) / spacingZ);
        twist = Math.abs(a - b - c + d) / (spacingX * spacingZ);
      }
    const [x, z]: readonly [Range, Range] = [
      rangeOf(climbsX),
      rangeOf(climbsZ),
    ];
    const isOne: boolean = firstColumn === lastColumn &&
      firstRow === lastRow &&
      !besideX &&
      !besideZ;
    return {
      height: rangeOf(heights),
      x,
      z,
      bend: x[0] === x[1] && z[0] === z[1] ? 0 : isOne ? twist : Infinity,
    };
  };
}

function prepareGraded(ground: IGradedGround): RangeReader {
  const { relief, beds, at } = ground;
  return ([left, back], [right, front]) => {
    const [x, z]: readonly [number, number] = [
      (left + right) / 2,
      (back + front) / 2,
    ];
    const radius: number = Math.sqrt(squareOf(right - left) + squareOf(front - back)) /
      2;
    const corners: readonly (readonly [number, number])[] = [
      [left, back],
      [right, back],
      [left, front],
      [right, front],
    ];
    const holder: IGroundBed | undefined = beds.find((bed) =>
      corners.every((corner) => bed.distance(...corner) === 0),
    );
    if (holder !== undefined) {
      const { x: climbX, z: climbZ }: IGroundSlope = holder.plane(x, z);
      return {
        height: rangeOf(corners.map((corner) => holder.plane(...corner).value)),
        x: [climbX, climbX],
        z: [climbZ, climbZ],
        bend: 0,
      };
    }

    const middle: IGroundSlope = relief.at(x, z);
    const turn: number = relief.curvature * radius;
    const rise: number = (Math.sqrt(middle.x * middle.x + middle.z * middle.z) +
      turn / 2) *
      radius;
    const climbsX: number[] = [middle.x - turn, middle.x + turn];
    const climbsZ: number[] = [middle.z - turn, middle.z + turn];
    let bend: number = relief.curvature;
    for (const { distance, plane, cut, fill } of beds) {
      const held: boolean = distance(x, z) <= radius;
      // A verge counts where it can come to the relief anywhere in the rectangle.
      const rates: readonly number[] = [
        ...(held || cut.at(x, z).value - cut.rate * radius <= middle.value + rise ? [cut.rate] : []),
        ...(held || fill.at(x, z).value + fill.rate * radius >= middle.value - rise ? [fill.rate] : []),
      ];
      if (rates.length === 0) continue;
      bend = Infinity;
      for (const rate of rates) {
        climbsX.push(-rate, rate);
        climbsZ.push(-rate, rate);
      }
      if (!held) continue;
      const own: IGroundSlope = plane(x, z);
      climbsX.push(own.x);
      climbsZ.push(own.z);
    }
    const [rangeX, rangeZ]: readonly [Range, Range] = [
      rangeOf(climbsX),
      rangeOf(climbsZ),
    ];
    const steepest: number = Math.sqrt(
      squareOf(Math.max(...rangeX.map(Math.abs))) + squareOf(Math.max(...rangeZ.map(Math.abs))),
    );
    const { value }: IGroundSlope = at(x, z);
    return {
      height: [value - steepest * radius, value + steepest * radius],
      x: rangeX,
      z: rangeZ,
      bend,
    };
  };
}

type Range = readonly [least: number, most: number];

function rangeOf(values: readonly number[]): Range {
  return values.reduce<Range>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Infinity, -Infinity],
  );
}
