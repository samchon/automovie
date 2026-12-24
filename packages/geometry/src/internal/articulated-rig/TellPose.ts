/**
 * Hear what a rig does not allow of a pose that it takes as asked.
 *
 * @param segments Where in the pose it stands, `links` or `travels` and then the link.
 * @param value The value that was asked for, or `null` where it is none.
 */
export type TellPose = (
  segments: readonly string[],
  reason: string,
  value: string | number | null,
) => void;
