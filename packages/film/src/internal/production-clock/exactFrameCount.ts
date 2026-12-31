import type { IPreparedFrameClock } from "./IPreparedFrameClock";
import { locateFrameCount } from "./locateFrameCount";

export function exactFrameCount(
  clock: IPreparedFrameClock,
  duration: number,
  fallback?: "floor" | "ceiling",
): number | null {
  return locateFrameCount(clock, duration, fallback).frame;
}
