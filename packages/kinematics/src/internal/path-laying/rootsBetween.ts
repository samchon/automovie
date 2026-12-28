import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";

/**
 * Find where a polynomial changes its sign between two numbers.
 *
 * Over the interval it is a mean of its control values, and it has at most as many roots there as
 * they change their sign. Without a change there is no root, and with one there is one. Otherwise
 * the roots of the slope part the interval into stretches with one root at most. The slopes are
 * asked in turn only as far down as they need to be, at most to the second degree with its closed form.
 *
 * @param coefficients From the constant on.
 * @param near How wide the interval may be whose middle is given as the root. It is never narrower
 *   than the step of the numbers.
 * @param read The value of a polynomial at a place.
 */
export function rootsBetween(
  coefficients: readonly number[],
  from: number,
  to: number,
  near: number,
  read: (coefficients: readonly number[], at: number) => number = valueAt,
): readonly number[] {
  const within: number = Math.max(
    near,
    Number.EPSILON * Math.max(Math.abs(from), Math.abs(to)),
  );
  const levels: ILevel[] = [];
  let borders: readonly number[] = [];
  for (
    let powers: readonly number[] = trimmed(coefficients);
    ;
    powers = powers.slice(1).map((one, index) => one * (index + 1))
  ) {
    if (powers.length <= 3) {
      borders = closedRoots(powers, from, to);
      break;
    }
    const end: number = read(powers, to);
    const { begin, changes } = readControls(powers, end, from, to);
    if (changes === 0) break;
    levels.push({ powers, begin, end });
    if (changes === 1) break;
  }
  for (const { powers, begin, end } of levels.reverse()) {
    const marks: readonly number[] = [from, ...borders, to];
    const values: readonly number[] = [
      begin,
      ...borders.map((at) => read(powers, at)),
      end,
    ];
    const roots: number[] = [];
    let last: number = 0;
    for (let index: number = 1; index < marks.length; ++index) {
      const [low, high]: readonly [number, number] = [
        values[last]!,
        values[index]!,
      ];
      if (high === 0) continue;
      if (low !== 0 && low > 0 !== high > 0) {
        if (index - last > 1) roots.push(marks[last + 1]!);
        else {
          const crossing = AutoMovieGeometryMath.bracketedCrossing({
            f: (at) => read(powers, at),
            past: (value) => value !== 0 && value > 0 === high > 0,
            low: marks[last]!,
            high: marks[index]!,
            known: { low, high },
            tolerance: within,
          });
          roots.push((crossing.low + crossing.high) / 2);
        }
      }
      last = index;
    }
    borders = roots;
  }
  return borders;
}

/** A polynomial or one of its slopes, with its values at both ends. */
interface ILevel {
  readonly powers: readonly number[];
  readonly begin: number;
  readonly end: number;
}

function valueAt(coefficients: readonly number[], at: number): number {
  return coefficients.reduceRight((sum, one) => sum * at + one, 0);
}

/** Leave out the highest powers that are not there. */
function trimmed(coefficients: readonly number[]): readonly number[] {
  let length: number = coefficients.length;
  while (length > 0 && coefficients[length - 1] === 0) --length;
  return coefficients.slice(0, length);
}

/** Where a polynomial of the second degree at most changes its sign. At a double root it does not. */
function closedRoots(
  [c = 0, b = 0, a = 0]: readonly number[],
  from: number,
  to: number,
): readonly number[] {
  const roots: readonly number[] =
    AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(a, b, c);
  if (a !== 0 && roots.length === 1) return [];
  return roots.filter((root) => from < root && root < to).sort((x, y) => x - y);
}

/**
 * The value at the begin of an interval, and how often the control values over it change their sign. That is
 * `null` where rounding or a root at an end leaves it open.
 */
function readControls(
  powers: readonly number[],
  end: number,
  from: number,
  to: number,
): { readonly begin: number; readonly changes: number | null } {
  const degree: number = powers.length - 1;
  const controls: number[] = [...powers];
  /** The same sums of absolute values, which bound what is lost by rounding. */
  const sizes: number[] = powers.map(Math.abs);
  // Begin at `from`, count in lengths of the interval and go over to control values.
  for (let index: number = 0; index < degree; ++index)
    for (let power: number = degree - 1; power >= index; --power) {
      controls[power]! += from * controls[power + 1]!;
      sizes[power]! += Math.abs(from) * sizes[power + 1]!;
    }
  const begin: number = controls[0]!;
  let factor: number = 1;
  for (let power: number = 1; power <= degree; ++power) {
    // The length to this power over the number of ways to choose so many of the degree.
    factor *= ((to - from) * power) / (degree - power + 1);
    controls[power]! *= factor;
    sizes[power]! *= Math.abs(factor);
  }
  for (let round: number = 1; round <= degree; ++round)
    for (let index: number = degree; index >= round; --index) {
      controls[index]! += controls[index - 1]!;
      sizes[index]! += sizes[index - 1]!;
    }
  let changes: number = 0;
  let last: number = begin;
  for (let index: number = 1; index <= degree; ++index) {
    const value: number = index === degree ? end : controls[index]!;
    if (
      index < degree &&
      sizes[index] !== 0 &&
      !(Math.abs(value) > 8 * degree * Number.EPSILON * sizes[index]!)
    )
      return { begin, changes: null };
    if (value === 0) continue;
    if (last !== 0 && last > 0 !== value > 0) ++changes;
    last = value;
  }
  return { begin, changes: changes > 0 && (begin === 0 || end === 0) ? null : changes };
}
