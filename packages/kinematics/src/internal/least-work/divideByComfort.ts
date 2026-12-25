import type { IComfortPart } from "../motion-measuring/IComfortPart";

/**
 * Divide a value among coordinates so that the sum of their costs is least.
 *
 * There the costs of all of them have one slope, except where one stands at its range. The
 * slope of a cost never falls, and it is made of straight pieces, so between two corners
 * every part goes on by a share that stays. The two corners around the value give the
 * answer without a search. Where costs are level, the parts leave the places nearest to
 * rest in proportion to the room that they have.
 *
 * What the ranges cannot take goes beyond them in equal parts, and whoever checks the
 * ranges finds it.
 *
 * @reference [S. Boyd and L. Vandenberghe, Convex Optimization (Cambridge University Press, 2004), Ch. 5.5](https://web.stanford.edu/~boyd/cvxbook/): KKT equal-subgradient water-filling for separable piecewise-quadratic convex minimization with box bounds and a single sum constraint.
 */
export function divideByComfort(
  coordinates: readonly IEasyPart[],
  value: number,
): number[] {
  // The value is always reached before all parts are that far.
  const far: number = coordinates.reduce((
    all: number,
    { rest, least, most }: IEasyPart,
  ): number =>
    all + [rest, least, most].reduce((sum: number, one: number): number => (Math.abs(one) < Infinity ? sum + Math.abs(one) : sum), 0), Math.abs(value) + 1);
  const slopes: number[] = coordinates
    .flatMap(({ parts, least, most }: IEasyPart): number[] => {
      const inside = (at: number): number => Math.min(most, Math.max(least, at));
      const corners: number[] = [-far, far, ...parts.flatMap((
        { least: from, most: to }: IComfortPart,
      ): number[] => [from, to])];
      return corners.map((at: number): number => inside(Math.min(far, Math.max(-far, at))))
        .map((at: number): number => slopeAt(parts.find((
          part: IComfortPart,
        ): boolean => at <= part.most)!, at));
    })
    .sort((a: number, b: number): number => a - b);

  let before: readonly Level[] | null = null;
  for (const slope of slopes) {
    const here: readonly Level[] = coordinates.map((one: IEasyPart): Level =>
      levelOf(one, slope),
    );
    const low: number = sumOf(here.map(([least]: Level): number => least));
    if (value < low) {
      if (before === null) break;
      const from: number[] = before.map(([, most]: Level): number => most);
      const share: number = (value - sumOf(from)) / (low - sumOf(from));
      return from.map(
        (one: number, index: number): number => one + share * (here[index]![0] - one),
      );
    }
    if (value <= sumOf(here.map(([, most]: Level): number => most)))
      return leaveRest(coordinates, here, value);
    before = here;
  }
  const ends: number[] = coordinates.map(
    ({ least, most }: IEasyPart): number => (before === null ? least : most),
  );
  return ends.map(
    (one: number): number => one + (value - sumOf(ends)) / ends.length,
  );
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

/** The values of a coordinate at which its cost has one slope. */
type Level = readonly [least: number, most: number];

function sumOf(numbers: readonly number[]): number {
  return numbers.reduce((all: number, one: number): number => all + one, 0);
}

function slopeAt({ origin, slope, bend }: IComfortPart, value: number): number {
  return bend === 0 ? slope : slope + 2 * bend * (value - origin);
}

/** Find where the cost of a coordinate has a slope: from the first place that has it to the last that has no more. */
function levelOf({ parts, least, most }: IEasyPart, slope: number): Level {
  const pieces = parts
    .map((part: IComfortPart) => ({ part, from: Math.max(part.least, least), to: Math.min(part.most, most) }))
    .filter(({ from, to }): boolean => from <= to);
  const place = ({ origin, slope: own, bend }: IComfortPart): number => origin +
    (slope -
    own) / (2 *
    bend);
  const first = pieces.find(
    ({ part, to }): boolean => slopeAt(part, to) >= slope,
  );
  const last = [...pieces].reverse().find(
    ({ part, from }): boolean => slopeAt(part, from) <= slope,
  );
  return [
    first === undefined
      ? most
      : slopeAt(first.part, first.from) >= slope
        ? first.from
        : place(first.part),
    last === undefined
      ? least
      : slopeAt(last.part, last.to) <= slope
        ? last.to
        : place(last.part),
  ];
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
