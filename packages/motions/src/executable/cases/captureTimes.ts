import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { orderTimes } from "./orderTimes";

/** Keep named moments visible alongside regular capture samples. */
export function captureTimes(
  interval: IAutoMovieMotionInterval,
  step: number,
  named: [number, string][],
): IMotionCaptureCase.ITime[] {
  const out: IMotionCaptureCase.ITime[] = named.map(([time, label]) => ({
    time,
    label,
  }));
  const count: number = Math.ceil((interval.end - interval.start) / step - 1e-9);
  for (let i: number = 0; i <= count; i++) {
    const time: number = Math.min(interval.end, interval.start + i * step);
    if (out.every((item) => Math.abs(item.time - time) > step / 4))
      out.push({ time, label: `${time.toFixed(2)} s` });
  }
  return orderTimes(out);
}
