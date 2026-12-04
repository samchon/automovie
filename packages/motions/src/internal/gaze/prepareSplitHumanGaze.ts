import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import type { IHumanGazeShares } from "./IHumanGazeShares";

/**
 * Split a gaze direction over the eyes, the head and the trunk.
 * Parameter recruit: Which segments may join; `auto` is `trunk`.
 * Parameter shares: The eyes' eccentricity before the head joins, the
 * head's yaw, down and up shares and the trunk's yaw share, degrees;
 * `SHARES` when absent.
 * Returns: The split of a direction's yaw from the trunk's facing, degrees,
 * positive to the performer's left, and its pitch from level, degrees,
 * positive down.
 */
export function prepareSplitHumanGaze(
  recruit: IAutoMovieMotionHumanGaze.Recruit = "auto",
  shares: IHumanGazeShares = HUMAN_GAZE_SHARES,
): (yaw: number, pitch: number) => IAutoMovieMotionHumanGaze.ISplit {
  if (recruit === "eyes")
    return (yaw: number, pitch: number): IAutoMovieMotionHumanGaze.ISplit => ({
      eyes: { yaw, pitch },
      head: { yaw: 0, pitch: 0 },
      trunk: 0,
    });
  const across: (total: number) => [number, number] = prepareSplitShare(
    shares.eyes,
    shares.head,
    shares.head,
  );
  const upright: (total: number) => [number, number] = prepareSplitShare(
    shares.eyes,
    shares.down,
    shares.up,
  );
  const still: boolean = recruit === "head";
  return (yaw: number, pitch: number): IAutoMovieMotionHumanGaze.ISplit => {
    const [eyeYaw, headYaw]: [number, number] = across(yaw);
    const headPitch: number = upright(pitch)[1];
    const beyond: number = yaw - eyeYaw - headYaw;
    const trunk: number = still
      ? 0
      : Math.sign(beyond) * Math.min(Math.abs(beyond), shares.trunk);
    return {
      eyes: { yaw: yaw - headYaw - trunk, pitch: pitch - headPitch },
      head: { yaw: headYaw, pitch: headPitch },
      trunk,
    };
  };
}

/**
 * One gaze axis split: the first part's share up to `first` either way, then
 * the next part's up to its limit on that side.
 */
function prepareSplitShare(
  first: number,
  limitPositive: number,
  limitNegative: number,
): (total: number) => [number, number] {
  return (total: number): [number, number] => {
    const lead: number = Math.sign(total) * Math.min(Math.abs(total), first);
    const rest: number = total - lead;
    const next: number =
      rest >= 0
        ? Math.min(rest, limitPositive)
        : Math.max(rest, -limitNegative);
    return [lead, next];
  };
}
