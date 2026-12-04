import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/** Target the live front arc of the rim for one or both hands. */
export function courtRimHand(
  hoop: string,
  radius: number,
  side: AutoMovieHumanSide,
  hands: 1 | 2,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "ring",
      of: { type: "site", entity: hoop, site: "rimOpening" },
      radius,
      share: hands === 1 ? 0.25 : side === "left" ? 0.375 : 0.125,
    },
    track: "live",
  };
}
