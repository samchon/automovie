import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

/*
 * A base's contact windows, each that pins a limb giving way over the seconds
 * a track closes that limb. A grip travels with its hand and a strike is the
 * movement's own, so those stay whole.
 */
export function releaseHumanContacts(
  windows: readonly IAutoMovieMotionHumanPreparedContact[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  return windows.flatMap(
    (
      window: IAutoMovieMotionHumanPreparedContact,
    ): IAutoMovieMotionHumanPreparedContact[] => {
      const limb: AutoMovieHumanLimb | undefined = LIMBS[window.part];
      return limb === undefined ||
        window.kind === "grip" ||
        window.kind === "strike"
        ? [window]
        : cut(window, closings(tracks, limb, duration));
    },
  );
}

/*
 * The limb each contact part belongs to; none for the head, the trunk and the
 * seat.
 */
const LIMBS: Readonly<
  Partial<
    Record<IAutoMovieMotionHumanPreparedContact["part"], AutoMovieHumanLimb>
  >
> = {
  leftFoot: "leftLeg",
  rightFoot: "rightLeg",
  leftLowerLeg: "leftLeg",
  rightLowerLeg: "rightLeg",
  leftUpperLeg: "leftLeg",
  rightUpperLeg: "rightLeg",
  leftHand: "leftArm",
  rightHand: "rightArm",
  leftLowerArm: "leftArm",
  rightLowerArm: "rightArm",
  leftUpperArm: "leftArm",
  rightUpperArm: "rightArm",
};

/*
 * The spans over which tracks close a limb, as shares of the motion, in time
 * order.
 */
function closings(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  limb: AutoMovieHumanLimb,
  duration: number,
): (readonly [number, number])[] {
  return tracks
    .filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.type === "limb" && track.limb === limb,
    )
    .map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): readonly [number, number] => [
        track.from / duration,
        track.to / duration,
      ],
    )
    .sort(
      (a: readonly [number, number], b: readonly [number, number]): number =>
        a[0] - b[0],
    );
}

/*
 * A window less some spans in time order.
 */
function cut(
  window: IAutoMovieMotionHumanPreparedContact,
  spans: readonly (readonly [number, number])[],
): IAutoMovieMotionHumanPreparedContact[] {
  const kept: IAutoMovieMotionHumanPreparedContact[] = [];
  let from: number = window.from;
  for (const [start, end] of spans) {
    if (end <= from || start >= window.to) continue;
    if (start > from) kept.push({ ...window, from, to: start });
    from = end;
  }
  if (window.to > from) kept.push({ ...window, from });
  return kept;
}
