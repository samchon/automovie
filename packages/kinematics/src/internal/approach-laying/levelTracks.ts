import type { ITrack } from "./ITrack";
import type { ITrackLimits } from "./ITrackLimits";
import { prepareLevelStep } from "./prepareLevelStep";

/**
 * Let a coordinate go to each target by the step that needs the least acceleration at its greatest speed, or
 * nothing where a way is longer than that speed can go in its time.
 *
 * The rate at the begin runs out and comes back in the time to the first target. A second one lets it do so
 * sooner, within the room that the range leaves at the begin and at that target.
 */
export function levelTracks(track: ITrack, { speed, least, most }: ITrackLimits): readonly ITrack[] {
  const targets: ITrack.ITarget[] = [];
  for (const [k, target] of track.targets.entries()) {
    const way: number = Math.abs(target.value[0]! - (track.targets[k - 1] ?? track).value[0]!);
    const seconds: number = target.second - target.time.begin;
    // Without a cruise the greatest speed is twice the mean one.
    const greatest: number = Math.min(2, (speed * seconds) / way);
    if (greatest <= 1) return [];
    targets.push(way === 0 ? target : { ...target, step: prepareLevelStep(target.step.peak, greatest) });
  }
  const level: ITrack = { ...track, targets, room: Infinity };
  const rate: number = track.rate[0]!;
  const room: number = Math.min(...[track, targets[0]!].map(({ value }) => (rate > 0 ? most - value[0]! : value[0]! - least)));
  return rate !== 0 && room > track.tolerance && room < Infinity ? [level, { ...level, room }] : [level];
}
