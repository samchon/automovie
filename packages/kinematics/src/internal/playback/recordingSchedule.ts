import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";
import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export function recordingSchedule(
  reader: Pick<Reader, "interval" | "actions" | "events" | "custody"> & {
    simulations?: readonly { duration: number;
      window: Pick<Reader.ISimulation["window"], "start" | "end" | "step" | "kind"> }[];
    footfalls?: readonly Pick<Reader.IFootfall, "filmSecond">[];
    contacts?: readonly Pick<Reader.IContact, "start" | "end">[];
  },
  rate: IAutoMovieProductionFrameRate,
) {
  const { numerator, denominator } = rate;
  const { start, end } = reader.interval;
  if (
    !Number.isSafeInteger(numerator) ||
    numerator <= 0 ||
    !Number.isSafeInteger(denominator) ||
    denominator <= 0
  )
    return null;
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
  const numDyadic = { significand: 0n, exponent: 0 };
  const denDyadic = { significand: n, exponent: 0 };
  for (let i: bigint = first; i <= last; i++) {
    numDyadic.significand = i * d;
    const time: number = Binary.roundDyadicQuotient(numDyadic, denDyadic);
    if (!(time > previous)) return null;
    previous = time;
    retain(time);
  }
  for (const { window, duration } of reader.simulations ?? []) {
    if (window.kind === "kinematic" || window.end < start || window.start > end)
      continue;
    const rate = 1 / (window.step ?? NaN);
    const count = Math.round(duration * rate);
    if (!(Number.isSafeInteger(rate) && rate > 0 && count > 0 && count < 0xffff_ffff &&
        duration === count / rate && window.start + duration <= window.end)) return null;
    retain(window.start);
    retain(window.start + duration);
    let lo = 1, hi = count;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (window.start + mid / rate < start) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < count; i++) {
      const time = window.start + i / rate;
      if (time > end) break;
      if (!(time > window.start + (i - 1) / rate)) return null;
      retain(time);
    }
  }
  for (const row of reader.footfalls ?? []) retain(row.filmSecond);
  for (const contact of reader.contacts ?? []) {
    retain(contact.start);
    retain(contact.end);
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
  return {
    rate: { numerator, denominator },
    filmSeconds: [...times].sort((a, b) => a - b),
  } satisfies Motion.ISchedule;
}
