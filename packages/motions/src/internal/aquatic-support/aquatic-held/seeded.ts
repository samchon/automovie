import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * A posture with each held arm's goal carrying its seed; an arm the posture
 * writes no goal for is left as it is.
 *
 * @param posture The posture.
 * @param seeds The seeds (`IHeld.seeds`).
 * @returns The posture.
 */
export function seeded(
  posture: IAutoMovieMotionHumanPosture,
  seeds: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>,
): IAutoMovieMotionHumanPosture {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  if (seeds.leftArm !== undefined && goals.leftArm !== undefined)
    goals.leftArm = { ...goals.leftArm, seed: seeds.leftArm };
  if (seeds.rightArm !== undefined && goals.rightArm !== undefined)
    goals.rightArm = { ...goals.rightArm, seed: seeds.rightArm };
  return { ...posture, limbs: goals };
}
