import { WALK_STATION_SAMPLES } from "./WALK_STATION_SAMPLES";
import type { WalkStationHorizontalPoint } from "../walk-tempo/WalkStationHorizontalPoint";
import type { WalkStationHorizontalRoot } from "./WalkStationHorizontalRoot";
import type { IPrepareWalkStationStretch as IStretch } from "./IPrepareWalkStationStretch";

/**
 * The stretches of a plan's way.
 */
export function prepareWalkStationWay(
  duration: number,
  rootAt: WalkStationHorizontalRoot,
): readonly IStretch[] {
  const way: IStretch[] = [];
  let start: number = 0;
  let from: number = 0;
  let root: WalkStationHorizontalPoint = rootAt(0);
  for (let i: number = 1; i <= WALK_STATION_SAMPLES; ++i) {
    const end: number = (i / WALK_STATION_SAMPLES) * duration;
    const now: WalkStationHorizontalPoint = rootAt(end);
    const to: number = from + Math.hypot(now.x - root.x, now.z - root.z);
    way.push({ start, end, from, to, rate: (to - from) / (end - start) });
    root = now;
    start = end;
    from = to;
  }
  return way;
}
