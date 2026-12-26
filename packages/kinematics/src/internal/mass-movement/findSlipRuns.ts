import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieTolerance,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ContactSlip } from "./ContactSlip";
import type { ISlipRun } from "./ISlipRun";

/** Parts of a stretch between two knots at which a slip is read where it is no rest. */
const PARTS: number = 8;

/** Part of the whole time below which a run that begins or ends beside a knot begins or ends there. */
const BESIDE: number = 1 / 100;

/**
 * Find the times in which a contact slides on.
 *
 * It rests while its speed could not take it farther than the tolerance in the whole time. What is
 * faster counts as sliding where it goes on by more than two tolerances, since both of its ends may
 * err by one. Where the slip turns round, one run ends and another begins.
 *
 * @param knots Seconds at which the movement of a side begins a new piece, with both ends, rising.
 * @returns Nothing where the slip cannot be read.
 */
export function findSlipRuns(
  slip: ContactSlip,
  knots: readonly number[],
  { distance, time }: IAutoMovieTolerance,
): readonly ISlipRun[] | null {
  const whole: number = knots.at(-1)! - knots[0]!;
  if (!(whole > 0)) return [];
  const still: number = distance / whole;
  const samples: ISample[] = [];
  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const read = (count: number): readonly ISample[] | null => {
      const found: ISample[] = [];
      for (let part: number = 0; part <= count; ++part) {
        const second: number = part === count
          ? end
          : stretch.start + (part * (end - stretch.start)) / count;
        const sample: number = index * (PARTS + 1) + (part * PARTS) / count;
        const one: Vector | null = slip(stretch, second, sample);
        if (!one) return null;
        found.push({ stretch, second, slip: one });
      }
      return found;
    };
    const coarse: readonly ISample[] | null = read(2);
    const fine: readonly ISample[] | null = coarse?.some(
      (one) => V.length(one.slip) > still,
    )
      ? read(PARTS)
      : coarse;
    if (!fine) return null;
    samples.push(...fine);
  }

  /** Halve the time between two samples of one stretch until it is as short as an instant may be wrong. */
  const part = (
    before: ISample,
    after: ISample,
    holds: (one: Vector) => boolean,
  ): readonly [last: number, first: number] => {
    let [low, high]: [number, number] = [before.second, after.second];
    if (before.stretch !== after.stretch) return [low, high];
    while (high - low > time) {
      const middle: number = (low + high) / 2;
      const one: Vector | null = slip(before.stretch, middle);
      if (one && holds(one)) low = middle;
      else high = middle;
    }
    return [low, high];
  };

  const runs: (ISlipRun & { readonly way: number })[] = [];
  let run: IOpenRun | null = null;
  const close = (last: number): void => {
    const { first, parts }: IOpenRun = run!;
    let [sum, way]: [Vector, number] = [{ x: 0, y: 0, z: 0 }, 0];
    for (const [index, one] of parts.slice(1).entries()) {
      const before: ISample = parts[index]!;
      sum =
        V.addScaled(sum, V.add(before.slip, one.slip), (one.second - before.second) / 2);
      way = Math.max(way, V.length(sum));
    }
    runs.push({ from: first, to: last, first, last, way });
    run = null;
  };
  let before: ISample | null = null;
  for (const sample of samples) {
    const isFast: boolean = V.length(sample.slip) > still;
    const last: ISample | null = before;
    before = sample;
    if (run && last) {
      const turns: boolean = isFast && V.dot(last.slip, sample.slip) < 0;
      if (isFast && !turns) {
        (run as IOpenRun).parts.push(sample);
        continue;
      }
      const [low, high] = part(
        last,
        sample,
        (one) => V.length(one) > still && V.dot(one, last.slip) > 0,
      );
      close(low);
      if (turns) run = { first: high, parts: [sample] };
      continue;
    }
    if (!isFast) continue;
    const [, first]: readonly [number, number] = last
      ? part(last, sample, (one) => V.length(one) <= still)
      : [0, sample.second];
    run = { first, parts: [sample] };
  }
  if (run) close(before!.second);

  // The slip rises from 0 and falls to it, and there its speed is that of a rest. A run begins where that is a knot.
  const sliding = runs.filter(({ way }) => way > 2 * distance);
  const beside = (second: number, low: number, high: number): number =>
    knots.find((knot) => knot >= low && knot <= high && Math.abs(knot - second) <= BESIDE * whole) ??
      second;
  const settled: ISlipRun[] = [];
  for (const [index, { first, last }] of sliding.entries()) {
    const known: ISlipRun | undefined = settled.at(-1);
    const joins: boolean = known !== undefined &&
      first - known.last <= 2 * time;
    const from: number = joins
      ? known!.to
      : beside(first, (known?.to ?? knots[0])!, first);
    const next: number | undefined = sliding[index + 1]?.first;
    const to: number = next !== undefined && next - last <= 2 * time
      ? last
      : beside(last, last, (next ?? knots.at(-1))!);
    if (to > from) settled.push({ from, to, first, last });
  }
  return settled;
}

/** A slip at a second of a stretch. */
interface ISample {
  readonly stretch: IAutoMovieMotionInterval;
  readonly second: number;
  readonly slip: Vector;
}

/** A run with the way that it slides, metres. */
interface IOpenRun {
  readonly first: number;
  readonly parts: ISample[];
}
