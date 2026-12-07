import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

/**
 * The reaching arm's limb track in a prepared reach, whose wrist and hand
 * rotation the preshape clears the part along.
 */
export function armTrack(
  reach: IAutoMovieMotionHumanPreparedPart,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedLimb {
  const arm: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const limb: IAutoMovieMotionHumanPreparedTrack | undefined = reach.tracks.find(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb" && track.limb === arm,
  );
  if (limb?.type !== "limb")
    throw new Error(
      `the ${side} arm's reach prepared no limb track to clear its grasp along; fix: reach the grasp with the gripping arm`,
    );
  return limb;
}
