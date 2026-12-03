import { MotionKeyFraction as F } from "./MotionKeyFraction";

interface ICountedInterval extends solveUnitPolynomialRoots.IUnitPolynomialRootInterval {
  readonly count: number;
}

interface ISturmPoint {
  readonly root: boolean;
  readonly variations: number;
}

interface IGridRoot {
  readonly start: number;
  readonly end: number;
  readonly count: number;
  readonly after: number;
}

interface IGridRoots {
  readonly atStart: number;
  readonly afterStart: number;
  readonly atEnd: number;
  readonly interior: readonly IGridRoot[];
}

/*
 * FCL ae86ecde788086110f8a4cea54ae1949df8a21d3, polysolver-inl.h, supplies
 * the closed-form candidates. Certify coverage with the square-free Sturm
 * sequence (FLINT, Counting and isolating real roots over Z).
 */
export function solveUnitPolynomialRoots<T>(
  coefficients: readonly F.IMotionKeyFraction[],
  accept: (roots: readonly solveUnitPolynomialRoots.IUnitPolynomialRootInterval[]) => T | undefined,
): T | undefined {
  const polynomial: bigint[] = trim(F.integers(coefficients));
  if (polynomial.length <= 1) return accept([]);
  const { squareFree, at } = prepareSturm(polynomial);

  function count(low: F.IMotionKeyFraction, high: F.IMotionKeyFraction): number {
    return openRootCount(at(low), at(high));
  }

  const total: number = count(F.zero, F.one);
  if (total === 0) return accept([]);
  let intervals: ICountedInterval[] = [];
  const radius: number = 2 ** -24;
  const guesses: readonly number[] = candidates(squareFree)
    .filter((x: number): boolean => x > 0 && x < 1)
    .sort((a: number, b: number): number => a - b);
  for (const guess of guesses) {
    const low: F.IMotionKeyFraction = F.from(Math.max(0, guess - radius));
    const high: F.IMotionKeyFraction = F.from(Math.min(1, guess + radius));
    const previous: ICountedInterval | undefined = intervals.at(-1);
    if (previous !== undefined && F.compare(previous.high, low) >= 0) continue;
    const inside: number = count(low, high);
    if (inside > 0) intervals.push({ low, high, count: inside });
  }
  if (
    intervals.reduce(
      (sum: number, entry: ICountedInterval): number => sum + entry.count,
      0,
    ) !== total
  )
    intervals = [{ low: F.zero, high: F.one, count: total }];

  for (let splits: number = 0; splits <= 256; ++splits) {
    if (splits % 8 === 0) {
      const result: T | undefined = accept(intervals);
      if (result !== undefined) return result;
    }
    if (splits === 256) break;
    let selected: number = 0;
    let width: F.IMotionKeyFraction = F.zero;
    for (const [index, interval] of intervals.entries()) {
      const size: F.IMotionKeyFraction = F.subtract(
        interval.high,
        interval.low,
      );
      if (F.compare(size, width) > 0) {
        selected = index;
        width = size;
      }
    }
    if (width.numerator === 0n) return accept(intervals);
    const { low, high, count: found }: ICountedInterval = intervals[selected]!;
    const middle: F.IMotionKeyFraction = F.scale(F.add(low, high), 1n, 2n);
    const left: number = count(low, middle);
    const exact: number = evaluate(squareFree, middle) === 0n ? 1 : 0;
    const right: number = found - left - exact;
    const next: ICountedInterval[] = [];
    if (left > 0) next.push({ low, high: middle, count: left });
    if (exact > 0) next.push({ low: middle, high: middle, count: 1 });
    if (right > 0) next.push({ low: middle, high, count: right });
    intervals.splice(selected, 1, ...next);
  }
  return undefined;
}

export namespace solveUnitPolynomialRoots {
  export interface IUnitPolynomialRootInterval {
    readonly low: F.IMotionKeyFraction;
    readonly high: F.IMotionKeyFraction;
  }

  /**
   * Encloses every distinct open-unit root on the covered seconds grid.
   *
   * Open gaps contain their stated count, excluding both endpoints. Point
   * enclosures prove represented equality. The sign is from the original
   * polynomial, so square-free counting preserves evidence of tangency.
   */
  export function encloseUnitPolynomialRoots(
    coefficients: readonly F.IMotionKeyFraction[],
    start: number,
    end: number,
    epoch: F.IMotionKeyFraction,
    duration: F.IMotionKeyFraction,
  ): IGridRoots {
    const polynomial: bigint[] = trim(F.integers(coefficients));
    const atStart: number = signAt(polynomial, F.zero);
    const afterStart: number =
      atStart === 0 ? signAt(polynomial, F.zero, 1) : atStart;
    const atEnd: number = signAt(polynomial, F.one);
    const interior: IGridRoot[] = [];
    if (polynomial.length > 1) {
      const { at } = prepareSturm(polynomial, true);
      const low: ISturmPoint = at(F.zero);
      const high: ISturmPoint = at(F.one);
      if (openRootCount(low, high) > 0) {
        const grid = solveUnitPolynomialRoots.binary64TimeGrid();
        function fraction(t: number): F.IMotionKeyFraction {
          return F.divide(F.subtract(F.from(t), epoch), duration);
        }

        function isolate(
          a: bigint,
          b: bigint,
          lo: ISturmPoint,
          hi: ISturmPoint,
        ): void {
          const count: number = openRootCount(lo, hi);
          if (count === 0) return;
          if (b - a === 1n) {
            const end: number = grid.time(b);
            interior.push({
              start: grid.time(a),
              end,
              count,
              // Use the left side when the upper second is itself a root.
              after: signAt(polynomial, fraction(end), -1),
            });
            return;
          }
          const m: bigint = (a + b) >> 1n;
          const t: number = grid.time(m);
          const u: F.IMotionKeyFraction = fraction(t);
          const mid: ISturmPoint = at(u);
          isolate(a, m, lo, mid);
          if (mid.root)
            interior.push({
              start: t,
              end: t,
              count: 1,
              after: signAt(polynomial, u, 1),
            });
          isolate(m, b, mid, hi);
        }

        // Only intervals containing roots split. A degree-six polynomial thus
        // takes at most 6 * 64 splits, including across zero and subnormal times.
        isolate(grid.index(start), grid.index(end), low, high);
      }
    }
    return { atStart, afterStart, atEnd, interior };
  }

  /** Orders finite seconds by their bits for bisection, with a single zero. */
  export function binary64TimeGrid(): IBinary64TimeGrid {
    const view: DataView = new DataView(new ArrayBuffer(8));
    const sign: bigint = 1n << 63n;
    return {
      index(t: number): bigint {
        view.setFloat64(0, t);
        const bits: bigint = view.getBigUint64(0);
        return bits < sign ? sign + bits : 2n * sign - bits;
      },
      time(index: bigint): number {
        view.setBigUint64(0, index >= sign ? index - sign : 2n * sign - index);
        return view.getFloat64(0);
      },
    };
  }
}

interface IBinary64TimeGrid {
  index(t: number): bigint;
  time(index: bigint): number;
}

interface ISturm {
  readonly squareFree: readonly bigint[];
  at(x: F.IMotionKeyFraction): ISturmPoint;
}

function prepareSturm(
  polynomial: bigint[],
  reduceContent: boolean = false,
): ISturm {
  let sequence: bigint[][] = sturm(polynomial, reduceContent);
  const gcd: bigint[] = sequence.at(-1)!;
  const squareFree: bigint[] =
    gcd.length > 1 ? divide(polynomial, gcd).quotient : polynomial;
  if (squareFree !== polynomial) sequence = sturm(squareFree, reduceContent);
  return {
    squareFree,
    at(x: F.IMotionKeyFraction): ISturmPoint {
      let previous: number = 0;
      let variations: number = 0;
      let root: boolean = false;
      for (const [i, term] of sequence.entries()) {
        const sign: number = signAt(term, x);
        if (i === 0) root = sign === 0;
        if (sign === 0) continue;
        if (previous * sign < 0) ++variations;
        previous = sign;
      }
      return { root, variations };
    },
  };
}

/** At a square-free root, ignoring zeros gives the right-hand variation. */
function openRootCount(low: ISturmPoint, high: ISturmPoint): number {
  return low.variations - high.variations - Number(high.root);
}

function signAt(p: readonly bigint[], x: F.IMotionKeyFraction, side?: -1 | 1): number {
  let row: readonly bigint[] = p;
  let sign: number = 1;
  while (row.length !== 0) {
    const value: bigint = evaluate(row, x);
    if (value !== 0n) return value > 0n ? sign : -sign;
    if (side === undefined) break;
    row = derivative(row);
    sign *= side;
  }
  return 0;
}

function trim(values: bigint[]): bigint[] {
  while (values.at(-1) === 0n) values.pop();
  return values;
}

function derivative(p: readonly bigint[]): bigint[] {
  return p
    .slice(1)
    .map(
      (coefficient: bigint, i: number): bigint => coefficient * BigInt(i + 1),
    );
}

function evaluate(p: readonly bigint[], x: F.IMotionKeyFraction): bigint {
  let value: bigint = p.at(-1)!;
  let denominator: bigint = 1n;
  for (let i: number = p.length - 2; i >= 0; --i) {
    denominator *= x.denominator;
    value = value * x.numerator + p[i]! * denominator;
  }
  return value;
}

interface IDivision {
  readonly quotient: bigint[];
  readonly remainder: bigint[];
}

/** Pseudo-division multiplies the dividend by positive factors only. */
function divide(a: readonly bigint[], b: readonly bigint[]): IDivision {
  let remainder: bigint[] = [...a];
  let quotient: bigint[] = new Array<bigint>(
    Math.max(0, a.length - b.length + 1),
  ).fill(0n);
  const leading: bigint = b.at(-1)!;
  const magnitude: bigint = leading < 0n ? -leading : leading;
  while (remainder.length >= b.length) {
    const offset: number = remainder.length - b.length;
    const factor: bigint = remainder.at(-1)! * (leading < 0n ? -1n : 1n);
    quotient = quotient.map((value: bigint): bigint => value * magnitude);
    quotient[offset] = quotient[offset]! + factor;
    remainder = remainder.map(
      (value: bigint, i: number): bigint =>
        value * magnitude - factor * (b[i - offset] ?? 0n),
    );
    trim(remainder);
  }
  return { quotient: trim(quotient), remainder };
}

function sturm(p: bigint[], reduceContent: boolean): bigint[][] {
  const sequence: bigint[][] = reduceContent
    ? [primitive(p), primitive(derivative(p))]
    : [p, derivative(p)];
  while (sequence.at(-1)!.length > 1) {
    const remainder: bigint[] = divide(
      sequence.at(-2)!,
      sequence.at(-1)!,
    ).remainder;
    if (remainder.length === 0) break;
    const next: bigint[] = remainder.map(
      (coefficient: bigint): bigint => -coefficient,
    );
    sequence.push(reduceContent ? primitive(next) : next);
  }
  return sequence;
}

/** FLINT's primitive remainder sequence divides out positive content. */
function primitive(polynomial: bigint[]): bigint[] {
  let content: bigint = 0n;
  for (const coefficient of polynomial) {
    let remainder: bigint = coefficient;
    while (remainder !== 0n)
      [content, remainder] = [remainder, content % remainder];
    if (content === 1n || content === -1n) return polynomial;
  }
  if (content < 0n) content = -content;
  return polynomial.map((coefficient: bigint): bigint => coefficient / content);
}

function candidates(p: readonly bigint[]): number[] {
  const leading: bigint = p.at(-1)!;
  const constant: number = F.round(F.make(p[0]!, leading));
  if (p.length === 2) return [-constant];
  const linear: number = F.round(F.make(p[1]!, leading));
  if (p.length === 3) {
    const half: number = linear / 2;
    const root: number = Math.sqrt(half * half - constant);
    return [-half + root, -half - root];
  }
  const quadratic: number = F.round(F.make(p[2]!, leading));
  const shift: number = quadratic / 3;
  const a: number = linear / 3 - shift * shift;
  const b: number = (constant + shift * (2 * shift * shift - linear)) / 2;
  const cube: number = a * a * a;
  const discriminant: number = b * b + cube;
  if (discriminant === 0) {
    const root: number = Math.cbrt(-b);
    return [2 * root - shift, -root - shift];
  }
  if (discriminant < 0) {
    const angle: number = Math.acos(-b / Math.sqrt(-cube)) / 3;
    const radius: number = 2 * Math.sqrt(-a);
    return [0, 1, 2].map(
      (phase: number): number =>
        radius * Math.cos(angle + phase * ((2 * Math.PI) / 3)) - shift,
    );
  }
  const root: number = Math.cbrt(Math.sqrt(discriminant) + Math.abs(b));
  return [(b > 0 ? -root + a / root : root - a / root) - shift];
}
