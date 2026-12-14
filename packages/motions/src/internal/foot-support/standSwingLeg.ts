import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

/** The unpivoted ankle that a single-support cut must bring to rest. */
export function standSwingLeg(
  name: AutoMovieMotionHumanActionKey,
  entry: IAutoMovieMotionHumanEntryState,
  motion: IAutoMovieMotionHumanPrepared,
): IAutoMovieMotionHumanPreparedLimb | undefined {
  if (
    name !== "stand" ||
    (entry.from?.family !== "walk" && entry.from?.family !== "approach") ||
    entry.feet.left.planted === entry.feet.right.planted
  )
    return undefined;
  const side: AutoMovieHumanSide = entry.feet.left.planted ? "right" : "left";
  for (const track of motion.tracks)
    if (
      track.type === "limb" &&
      track.limb === `${side}Leg` &&
      track.input === undefined &&
      track.on === undefined &&
      track.pivot === undefined
    )
      return track;
  return undefined;
}
