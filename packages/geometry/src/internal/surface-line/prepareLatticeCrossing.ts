import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Prepare where a line that is not upright passes through a level, a plane or a height grid, metres along it.
 *
 * Over one cell of a grid the height is a product of two linear functions, so along a line it is a
 * quadratic one. Three heights give it, and beyond the grid it stays the same rule with a constant. A place
 * on the border of two cells may come twice, and places beyond the boundary are not yet left out.
 *
 * The first line reads the box around the ground. Each line then reads only the cells that it passes in it.
 */
export function prepareLatticeCrossing(
  rule: Exclude<IAutoMovieHeightRule, IAutoMovieHeightRule.IGraded>, boundary: readonly IAutoMovieEnvironmentPlanPoint[], height: (
    x: number,
    z: number,
  ) => number,
): (
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  minimum?: number,
  stop?: (distance: number) => boolean,
) => readonly number[] {
  let known: IGroundBox | null = null;
  return (from, along, start, stop) => {
    const minimum: number = start === undefined ? -Infinity : start;
    if (known === null) known = readBox();
    const { x, y, z, reach }: IGroundBox = known;
    const [begin, end]: Range = clip([
      [x, from.x, along.x],
      [z, from.z, along.z],
      [y, from.y, along.y],
    ], WIDER * reach);
    if (!(begin <= end)) return [];
    const found: number[] = [];
    const nextX = rule.kind === "heightfield"
      ? cut(rule.originX, rule.spacingX, rule.columns, from.x, along.x)
      : () => end;
    const nextZ = rule.kind === "heightfield"
      ? cut(rule.originZ, rule.spacingZ, rule.rows, from.z, along.z)
      : () => end;
    let xCut = nextX();
    let zCut = nextZ();
    let first = begin;
    let a: number | undefined;
    // Merge the two ordered sets of borders, including duplicate corners.
    // Preserve the original endpoints even in the cell containing minimum.
    for (;;) {
      const last = Math.min(xCut, zCut);
      if (first + (last - first) >= minimum) {
        const before = found.length;
        a ??= over(first);
        const b = over((first + last) / 2);
        const c = over(last);
        cross(first, last, a, b, c);
        a = c;
        // Process both quadratic roots. All later cells start at last.
        if (stop) {
          let done = false;
          for (let i = before; i < found.length; ++i)
            if (stop(found[i]!) && found[i]! <= last) done = true;
          if (done) break;
        }
      } else a = undefined;
      if (last === end) break;
      if (xCut <= zCut) xCut = nextX();
      else zCut = nextZ();
      first = last;
    }
    return found;

    /** Height of the line over the ground. */
    function over(distance: number): number {
      return from.y + distance * along.y -
        height(from.x + distance * along.x, from.z + distance * along.z);
    }
    /** Where the height over one stretch is 0, by its values at the begin, the middle and the end. */
    function cross(
      first: number,
      last: number,
      a: number,
      b: number,
      c: number,
    ): void {
      const [square, linear]: Range = [2 * (a - 2 * b + c), 4 * b - 3 * a - c];
      const part: number = linear * linear - 4 * square * a;
      if (part < 0) return;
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
    /** Cut the stretch where it passes from one row of cells into the next. */
    function cut(
      origin: number,
      spacing: number,
      count: number,
      start: number,
      rate: number,
    ): () => number {
      if (rate === 0) return () => end;
      const [one, two]: Range = [
        (start + begin * rate - origin) / spacing,
        (start + end * rate - origin) / spacing,
      ];
      // One border more to both sides, so that rounding leaves none out.
      const last: number = Math.min(count - 1, Math.ceil(Math.max(one, two)) + 1);
      const first = Math.max(0, Math.floor(Math.min(one, two)) - 1);
      const step = rate > 0 ? 1 : -1;
      let index = step > 0 ? first : last;
      return () => {
        while (index >= first && index <= last) {
          const distance = (origin + index * spacing - start) / rate;
          index += step;
          if (distance > begin && distance < end) return distance;
        }
        return end;
      };
    }
  };

  /** The box around the ground, with its coordinate that is farthest from 0. */
  function readBox(): IGroundBox {
    const [x, z]: readonly [Range, Range] = [
      rangeOf(boundary.map((corner) => corner.x)),
      rangeOf(boundary.map((corner) => corner.z)),
    ];
    const y: Range = rangeOf(
      rule.kind === "heightfield"
        ? rule.samples
        : boundary.map((corner) => height(corner.x, corner.z)),
    );
    return {
      x,
      y,
      z,
      reach: [x, y, z].flat().reduce((most, one) => Math.max(most, Math.abs(one)), 0),
    };
  }
}

/** Share of the greatest coordinate by which the box around a ground is widened, so that rounding loses no place at its sides. */
const WIDER: number = 1e-3;

type Range = readonly [least: number, most: number];

/** Between which places a ground lies along each axis, metres. */
interface IGroundBox {
  readonly x: Range;
  readonly y: Range;
  readonly z: Range;

  /** Greatest coordinate, metres from 0. */
  readonly reach: number;
}

function rangeOf(values: readonly number[]): Range {
  return values.reduce<Range>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Infinity, -Infinity],
  );
}

/** The stretch of a line in a box that is widened to all sides, empty where the first number is the greater one. */
function clip(
  axes: readonly (readonly [range: Range, origin: number, rate: number])[],
  wide: number,
): Range {
  let [low, high]: [number, number] = [-Infinity, Infinity];
  for (const [[least, most], origin, rate] of axes) {
    if (rate === 0) {
      if (origin < least - wide || origin > most + wide) return [1, 0];
      continue;
    }
    const [one, two]: Range = [
      (least - wide - origin) / rate,
      (most + wide - origin) / rate,
    ];
    low = Math.max(low, Math.min(one, two));
    high = Math.min(high, Math.max(one, two));
  }
  return [low, high];
}
