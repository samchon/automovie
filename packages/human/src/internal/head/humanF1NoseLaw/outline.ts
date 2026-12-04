import type { INose } from "./INose";
import { tip } from "./tip";

export function outline(nose: INose, t: number): number {
  const [station, ahead]: [number, number] = tip(nose);
  if (t <= 0 || t >= nose.height) return 0;
  return t <= station
    ? (ahead * t) / station
    : (ahead * (nose.height - t)) / (nose.height - station);
}
