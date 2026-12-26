import type { ITrack } from "./ITrack";
import type { ITrackLimits } from "./ITrackLimits";
import { prepareLevelStep } from "./prepareLevelStep";

/**
 * Let a coordinate go to each target by the step that needs the least acceleration at its greatest speed,
 * or `null` where a way is longer than that speed can go in its time.
 */
export function levelTrack(track: ITrack, { speed }: ITrackLimits): ITrack | null {
  const targets: ITrack.ITarget[] = [];
  for (const [k, target] of track.targets.entries()) {
    const way: number = Math.abs(target.value[0]! - (track.targets[k - 1] ?? track).value[0]!);
    const seconds: number = target.second - target.time.begin;
    // Without a cruise the greatest speed is twice the mean one.
    const greatest: number = Math.min(2, (speed * seconds) / way);
    if (greatest <= 1) return null;
    targets.push(way === 0 ? target : { ...target, step: prepareLevelStep(target.step.peak, greatest) });
  }
  return { ...track, targets };
}
