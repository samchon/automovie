import type { IComfortPart } from "../motion-measuring/IComfortPart";

/**
 * Divide a value among coordinates so that the sum of their costs is least.
 *
 * There the costs of all of them have one slope, except where one stands at its range. The
 * slope of a cost never falls, and it is made of straight pieces, so between two corners
 * every part goes on by a share that stays. Binary search over the sorted corner slopes
 * locates the active slope or interval in logarithmic probes. Where costs are level, the
 * parts leave the places nearest to rest in proportion to the room that they have.
 *
 * What the ranges cannot take goes beyond them in equal parts, and whoever checks the
 * ranges finds it.
 *
 * @param rate Optional rate of the whole value; when supplied together with `outRates`,
 *   writes each coordinate's exact directional rate on the active linear piece.
 * @reference [S. Boyd and L. Vandenberghe, Convex Optimization (Cambridge University Press, 2004), Ch. 5.5](https://web.stanford.edu/~boyd/cvxbook/): KKT equal-subgradient water-filling for separable piecewise-quadratic convex minimization with box bounds and a single sum constraint.
 */
export function divideByComfort(
  coordinates: readonly IEasyPart[],
  value: number,
  rate?: number,
  outRates?: number[],
): number[] {
  const count: number = coordinates.length;
  let far: number = Math.abs(value) + 1;
  for (let i: number = 0; i < count; ++i) {
    const { rest, least, most } = coordinates[i]!;
    if (Math.abs(rest) < Infinity) far += Math.abs(rest);
    if (Math.abs(least) < Infinity) far += Math.abs(least);
    if (Math.abs(most) < Infinity) far += Math.abs(most);
  }

  const clipped: IClippedPiece[][] = new Array(count);
  const rawSlopes: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const { parts, least, most } = coordinates[i]!;
    const pieces: IClippedPiece[] = [];
    for (let j: number = 0; j < parts.length; ++j) {
      const part: IComfortPart = parts[j]!;
      const from: number = Math.max(part.least, least);
      const to: number = Math.min(part.most, most);
      if (from <= to) {
        const slopeFrom: number = slopeAt(part, from);
        const slopeTo: number = slopeAt(part, to);
        pieces.push({ part, from, to, slopeFrom, slopeTo });
      }
    }
    clipped[i] = pieces;
    const clampInside = (at: number): number =>
      Math.min(most, Math.max(least, Math.min(far, Math.max(-far, at))));
    const pushCornerSlope = (at: number): void => {
      const x: number = clampInside(at);
      for (let j: number = 0; j < pieces.length; ++j) {
        const piece: IClippedPiece = pieces[j]!;
        if (x <= piece.to) {
          rawSlopes.push(slopeAt(piece.part, x));
          return;
        }
      }
      if (pieces.length > 0)
        rawSlopes.push(slopeAt(pieces[pieces.length - 1]!.part, x));
    };
    pushCornerSlope(-far);
    pushCornerSlope(far);
    for (let j: number = 0; j < pieces.length; ++j) {
      const piece: IClippedPiece = pieces[j]!;
      pushCornerSlope(piece.part.least);
      pushCornerSlope(piece.part.most);
    }
  }
  rawSlopes.sort((a: number, b: number): number => a - b);
  const slopes: number[] = [];
  for (let i: number = 0; i < rawSlopes.length; ++i) {
    const s: number = rawSlopes[i]!;
    if (slopes.length === 0 || s !== slopes[slopes.length - 1])
      slopes.push(s);
  }

  const evalSlope = (slope: number): ISlopeEval => {
    const levels: Level[] = new Array<Level>(count);
    let sumLow: number = 0;
    let sumHigh: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const coord: IEasyPart = coordinates[i]!;
      const level: Level = levelOf(clipped[i]!, coord.least, coord.most, slope);
      levels[i] = level;
      sumLow += level[0];
      sumHigh += level[1];
    }
    return { levels, sumLow, sumHigh };
  };

  const writeEqualRates = (): void => {
    if (outRates === undefined || rate === undefined) return;
    const share: number = rate / count;
    for (let i: number = 0; i < count; ++i) outRates[i] = share;
  };

  const writeIntervalRates = (before: ISlopeEval, after: ISlopeEval): void => {
    if (outRates === undefined || rate === undefined) return;
    const denom: number = after.sumLow - before.sumHigh;
    if (denom <= 0) {
      writeEqualRates();
      return;
    }
    for (let i: number = 0; i < count; ++i)
      outRates[i] = ((after.levels[i]![0] - before.levels[i]![1]) / denom) * rate;
  };

  const writeFlatRates = (
    idx: number,
    here: ISlopeEval,
    values: readonly number[],
  ): void => {
    if (outRates === undefined || rate === undefined) return;
    if (rate === 0) {
      for (let i: number = 0; i < count; ++i) outRates[i] = 0;
      return;
    }
    const dir: number = Math.sign(rate);
    if (dir > 0 && value >= here.sumHigh) {
      if (idx + 1 < slopes.length) {
        const next: ISlopeEval = evalSlope(slopes[idx + 1]!);
        if (next.sumLow > here.sumHigh) {
          writeIntervalRates(here, next);
          return;
        }
        writeFlatRates(idx + 1, next, values);
        return;
      }
      writeEqualRates();
      return;
    }
    if (dir < 0 && value <= here.sumLow) {
      if (idx > 0) {
        const prev: ISlopeEval = evalSlope(slopes[idx - 1]!);
        if (here.sumLow > prev.sumHigh) {
          writeIntervalRates(prev, here);
          return;
        }
        writeFlatRates(idx - 1, prev, values);
        return;
      }
      writeEqualRates();
      return;
    }
    const near: number[] = here.levels.map(
      ([least, most]: Level, index: number): number =>
        Math.min(most, Math.max(least, coordinates[index]!.rest)),
    );
    const left: number = value - sumOf(near);
    const roomSign: number = left === 0 ? dir : left;
    const rooms: number[] = here.levels.map(
      ([least, most]: Level, index: number): number =>
        roomSign > 0 ? most - near[index]! : near[index]! - least,
    );
    const endless: number = rooms.filter((r: number): boolean => r === Infinity).length;
    const whole: number = sumOf(rooms);
    for (let i: number = 0; i < count; ++i) {
      const share: number = endless > 0
        ? (rooms[i] === Infinity ? 1 / endless : 0)
        : whole > 0
          ? rooms[i]! / whole
          : 1 / count;
      outRates[i] = share * rate;
    }
  };

  if (slopes.length === 0) {
    const ends: number[] = coordinates.map(({ least }: IEasyPart): number => least);
    const total: number = sumOf(ends);
    writeEqualRates();
    return ends.map((one: number): number => one + (value - total) / count);
  }

  const firstEval: ISlopeEval = evalSlope(slopes[0]!);
  if (value < firstEval.sumLow) {
    const ends: number[] = coordinates.map(({ least }: IEasyPart): number => least);
    const total: number = sumOf(ends);
    writeEqualRates();
    return ends.map((one: number): number => one + (value - total) / count);
  }
  if (value <= firstEval.sumHigh) {
    const result: number[] = leaveRest(coordinates, firstEval.levels, value);
    writeFlatRates(0, firstEval, result);
    return result;
  }

  const lastIdx: number = slopes.length - 1;
  const lastEval: ISlopeEval = evalSlope(slopes[lastIdx]!);
  if (value > lastEval.sumHigh) {
    const ends: number[] = coordinates.map(({ most }: IEasyPart): number => most);
    const total: number = sumOf(ends);
    writeEqualRates();
    return ends.map((one: number): number => one + (value - total) / count);
  }

  // Binary search for the smallest index `hi` with sumHigh(slopes[hi]) >= value.
  let lo: number = 0;
  let hi: number = lastIdx;
  let loEval: ISlopeEval = firstEval;
  let hiEval: ISlopeEval = lastEval;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >>> 1;
    const midEval: ISlopeEval = evalSlope(slopes[mid]!);
    if (value <= midEval.sumHigh) {
      hi = mid;
      hiEval = midEval;
    } else {
      lo = mid;
      loEval = midEval;
    }
  }

  if (value >= hiEval.sumLow) {
    const result: number[] = leaveRest(coordinates, hiEval.levels, value);
    writeFlatRates(hi, hiEval, result);
    return result;
  }
  const denom: number = hiEval.sumLow - loEval.sumHigh;
  const share: number = (value - loEval.sumHigh) / denom;
  writeIntervalRates(loEval, hiEval);
  const result: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    const from: number = loEval.levels[i]![1];
    result[i] = from + share * (hiEval.levels[i]![0] - from);
  }
  return result;
}

/** One coordinate that takes a part of a turn or length. */
interface IEasyPart {
  /** Its comfort as squares, rising. */
  readonly parts: readonly IComfortPart[];

  readonly rest: number;

  /** Its range. */
  readonly least: number;
  readonly most: number;
}

interface IClippedPiece {
  readonly part: IComfortPart;
  readonly from: number;
  readonly to: number;
  readonly slopeFrom: number;
  readonly slopeTo: number;
}

interface ISlopeEval {
  readonly levels: readonly Level[];
  readonly sumLow: number;
  readonly sumHigh: number;
}

/** The values of a coordinate at which its cost has one slope. */
type Level = readonly [least: number, most: number];

function sumOf(numbers: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < numbers.length; ++i) sum += numbers[i]!;
  return sum;
}

function slopeAt({ origin, slope, bend }: IComfortPart, value: number): number {
  return bend === 0 ? slope : slope + 2 * bend * (value - origin);
}

/** Find where the cost of a coordinate has a slope: from the first place that has it to the last that has no more. */
function levelOf(
  pieces: readonly IClippedPiece[],
  least: number,
  most: number,
  slope: number,
): Level {
  const n: number = pieces.length;
  let firstIdx: number = -1;
  for (let i: number = 0; i < n; ++i) {
    if (pieces[i]!.slopeTo >= slope) {
      firstIdx = i;
      break;
    }
  }
  let lastIdx: number = -1;
  for (let i: number = n - 1; i >= 0; --i) {
    if (pieces[i]!.slopeFrom <= slope) {
      lastIdx = i;
      break;
    }
  }
  const low: number = firstIdx < 0
    ? most
    : pieces[firstIdx]!.slopeFrom >= slope
      ? pieces[firstIdx]!.from
      : pieces[firstIdx]!.part.origin +
        (slope - pieces[firstIdx]!.part.slope) / (2 * pieces[firstIdx]!.part.bend);
  const high: number = lastIdx < 0
    ? least
    : pieces[lastIdx]!.slopeTo <= slope
      ? pieces[lastIdx]!.to
      : pieces[lastIdx]!.part.origin +
        (slope - pieces[lastIdx]!.part.slope) / (2 * pieces[lastIdx]!.part.bend);
  return [low, high];
}

/** Take a value from levels of the cost, each part as near to its rest as it can stay. */
function leaveRest(
  coordinates: readonly IEasyPart[],
  levels: readonly Level[],
  value: number,
): number[] {
  const near: number[] = levels.map(
    ([least, most]: Level, index: number): number =>
      Math.min(most, Math.max(least, coordinates[index]!.rest)),
  );
  const left: number = value - sumOf(near);
  if (left === 0) return near;
  const rooms: number[] = levels.map(
    ([least, most]: Level, index: number): number => (left > 0
      ? most - near[index]!
      : near[index]! - least),
  );
  const endless: number = rooms.filter(
    (room: number): boolean => room === Infinity,
  ).length;
  const whole: number = sumOf(rooms);
  return near.map((one: number, index: number): number => {
    // Without room only the rounding of the sums is left.
    const share: number = endless > 0 ? (rooms[index] === Infinity ? 1 / endless : 0) : whole > 0 ? rooms[index]! / whole : 1 / rooms.length;
    return one + left * share;
  });
}
