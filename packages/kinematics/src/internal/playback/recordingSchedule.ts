import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

export function recordingSchedule(
  reader: Pick<Reader, "interval" | "actions" | "events" | "custody">,
  rate: IAutoMovieProductionFrameRate,
): Motion.ISchedule | null {
  const { numerator, denominator } = rate;
  const { start, end } = reader.interval;
  if (![numerator, denominator].every((n) => Number.isSafeInteger(n) && n > 0)) return null;
  if (!(start >= 0 && end >= start && Number.isFinite(end))) return null;
  const [a, b, unit] = Binary.finiteBinary64Grid([start, end, 1]);
  const n: bigint = BigInt(numerator);
  const d: bigint = BigInt(denominator);
  const step: bigint = unit * d;
  const first: bigint = (a * n + step - 1n) / step;
  const last: bigint = b * n / step;
  if (last - first >= 2n ** 32n - 2n) return null;
  const times: Set<number> = new Set([start, end]);
  function retain(time: number): void {
    if (start <= time && time <= end) times.add(time);
  }
  let previous: number = -Infinity;
  for (let i: bigint = first; i <= last; i++) {
    const time: number = Binary.roundDyadicQuotient(
      { significand: i * d, exponent: 0 }, { significand: n, exponent: 0 });
    if (!(time > previous)) return null;
    previous = time;
    retain(time);
  }
  for (const row of reader.custody) {
    retain(row.interval.start);
    retain(row.interval.end);
  }
  for (const action of reader.actions) {
    retain(action.interval.start);
    retain(action.interval.end);
    for (const anchor of action.instants) retain(anchor.filmSecond);
  }
  for (const event of reader.events) retain(event.filmSecond);
  return { rate: { numerator, denominator }, filmSeconds: [...times].sort((a, b) => a - b) };
}
