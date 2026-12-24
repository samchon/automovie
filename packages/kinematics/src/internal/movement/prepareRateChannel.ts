import { AutoMovieGeometryRotationOperations as R } from "@automovie/geometry";
import type { IAutoMovieMotionTravelRate } from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";

// SciPy e29dcb65 scipy/integrate/_quadrature.py:317-328,
// tests/test_quadrature.py:183-192. A trapezoid integrates a linear
// angular rate exactly. Keep degrees at the boundary of each ramp.
export function prepareRateChannel(
  drive: IAutoMovieMotionTravelRate, start: number, end: number, legs?: readonly { start: number }[],
): IEntityClock.IChannel | null {
  if (!drive.keys.length || !(end > start && Number.isFinite(end)) ||
      (drive.change !== undefined &&
        !(drive.change >= 0 &&
        Number.isFinite(drive.change)))) return null;
  const keys: { time: number; rate: number }[] = [];
  const scale: number = drive.unit === "rpm" ? 360 / 60 : R.RAD2DEG;
  for (const { at, rate } of drive.keys) {
    const time = at === "start"
      ? start
      : "time" in at
        ? at.time
        : legs?.[at.leg]?.start;
    if (time === undefined) return null;
    keys.push({ time, rate: rate * scale });
  }
  const moves: IEntityClock.IMove[] = [];
  let angle: number = 0;
  function append(
    from: number,
    to: number,
    initial: number,
    final: number,
  ): boolean {
    const next: number = angle + (to - from) * (initial / 2 + final / 2);
    if (
      !Number.isFinite(next) ||
      !Number.isFinite((final - initial) / (to - from))
    )
      return false;
    moves.push({
      start: from,
      end: to,
      from: angle,
      to: next,
      shape: { type: "rate", initial, final },
    });
    angle = next;
    return true;
  }
  for (const [i, key] of keys.entries()) {
    const next = keys[i + 1];
    const until: number = next?.time ?? end;
    if (!(key.time >= start && until <= end && Number.isFinite(key.rate) &&
        (next ? until > key.time : until >= key.time))) return null;
    if (key.time === until) break;
    const finish: number = !next || drive.change === undefined
      ? until
      : key.time + drive.change;
    if (finish > until || (drive.change && finish === key.time)) return null;
    const target: number = next?.rate ?? key.rate;
    if (finish > key.time && !append(key.time, finish, key.rate, target))
      return null;
    if (finish < until && !append(finish, until, target, target)) return null;
  }
  return { link: drive.link, initial: 0, moves, axis: drive.axis };
}
