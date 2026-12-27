import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Where a line that is not upright passes through a level, a plane or a height grid, metres along it.
 *
 * Over one cell of a grid the height is a product of two linear functions, so along a line it is a
 * quadratic one. Three heights give it, and beyond the grid it stays the same rule with a constant. A place
 * on the border of two cells may come twice, and places beyond the boundary are not yet left out.
 */
export function crossLatticeGround(
  rule: Exclude<IAutoMovieHeightRule, IAutoMovieHeightRule.IGraded>, boundary: readonly IAutoMovieEnvironmentPlanPoint[], height: (
    x: number,
    z: number,
  ) => number,
  from: IAutoMovieVector3, along: IAutoMovieVector3,
): readonly number[] {
  const heights: readonly number[] = rule.kind === "heightfield"
    ? rule.samples
    : boundary.map(({ x, z }) => height(x, z));
  const widest = (values: readonly number[]): number => values.reduce(
    (most, one) => Math.max(most, Math.abs(one)),
    0,
  );
  const reach: number = Math.max(
    widest(heights),
    ...boundary.map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))),
  );
  const wide: number = WIDER * reach;
  const [begin, end]: readonly [number, number] = clip();
  if (!(begin <= end)) return [];
  const knots: number[] = [begin, end];
  if (rule.kind === "heightfield") {
    const { originX, spacingX, columns, originZ, spacingZ, rows } = rule;
    cut(originX, spacingX, columns, from.x, along.x);
    cut(originZ, spacingZ, rows, from.z, along.z);
    knots.sort((a, b) => a - b);
  }
  const found: number[] = [];
  for (let at: number = 0; at + 1 < knots.length; ++at) {
    const [first, last]: readonly [number, number] = [
      knots[at]!,
      knots[at + 1]!,
    ];
    const [a, b, c]: readonly [number, number, number] = [
      over(first),
      over((first + last) / 2),
      over(last),
    ];
    const [square, linear]: readonly [number, number] = [
      2 * (a - 2 * b + c),
      4 * b - 3 * a - c,
    ];
    const part: number = linear * linear - 4 * square * a;
    if (part < 0) continue;
    // Citardauq's form of the one root keeps its digits when the other one is far away.
    const half: number = -(linear +
      (linear < 0 ? -1 : 1) * Math.sqrt(part)) /
      2;
    for (const share of [half / square, a / half]) {
      const held: number = Math.min(1, Math.max(0, share));
      // An end that lies on the ground but for rounding counts, so that no place is lost between two stretches.
      if (
        share === held ||
        Math.abs(over(first + held * (last - first))) <= weldDistance(reach)
      )
        found.push(first + held * (last - first));
    }
  }
  return found;

  /** Height of the line over the ground. */
  function over(distance: number): number {
    return from.y + distance * along.y -
      height(from.x + distance * along.x, from.z + distance * along.z);
  }
  /** The stretch of the line in the box around the ground. */
  function clip(): readonly [number, number] {
    let [low, high]: [number, number] = [-Infinity, Infinity];
    const [xs, zs]: readonly [readonly number[], readonly number[]] = [
      boundary.map(({ x }) => x),
      boundary.map(({ z }) => z),
    ];
    for (
      const [values, origin, rate] of
      [
        [xs, from.x, along.x],
        [zs, from.z, along.z],
        [heights, from.y, along.y],
      ] as const
    ) {
      const [least, most]: readonly [number, number] = values.reduce(
        ([small, great], one): [number, number] => [
          Math.min(small, one),
          Math.max(great, one),
        ],
        [Infinity, -Infinity],
      );
      if (rate === 0) {
        if (origin < least - wide || origin > most + wide) return [1, 0];
        continue;
      }
      const [one, two]: readonly [number, number] = [
        (least - wide - origin) / rate,
        (most + wide - origin) / rate,
      ];
      low = Math.max(low, Math.min(one, two));
      high = Math.min(high, Math.max(one, two));
    }
    return [low, high];
  }
  /** Cut the stretch where it passes from one row of cells into the next. */
  function cut(
    origin: number,
    spacing: number,
    count: number,
    start: number,
    rate: number,
  ): void {
    if (rate === 0) return;
    for (let index: number = 0; index < count; ++index) {
      const distance: number = (origin + index * spacing - start) / rate;
      if (distance > begin && distance < end) knots.push(distance);
    }
  }
}

/** Share of the greatest coordinate by which the box around a ground is widened, so that rounding loses no place at its sides. */
const WIDER: number = 1e-3;
