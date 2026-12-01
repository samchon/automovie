import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import type { ITrajectoryHumanLegsProps } from "./ITrajectoryHumanLegsProps";
import type { TrajectoryHumanLegsSeeded } from "./TrajectoryHumanLegsSeeded";
import type { TrajectoryLimbSwivelsReader } from "./TrajectoryLimbSwivelsReader";
import { trajectoryLimbSwivelsSwivels } from "./trajectoryLimbSwivelsSwivels";

/*
 * A law's leg goals traced once over its action, so every reader of its
 * posture places the legs at one configuration
 * (`IAutoMovieHumanLimbGoal.seed`): the legs' swivel-and-branch trajectory on the
 * frame grid and at the law's instants (`trajectoryLimbSwivels`, on the legs
 * alone), its first knot placed at each leg as the action was entered and every
 * later knot continuing the one before (Tolani, Goswami and Badler 2000,
 * section 3.2.4: the swivel is the limb's one free coordinate on its goal). The
 * law stamps each second's seeds on its leg goals before anything reads its
 * posture's bones (a seated hand laid on the thigh its leg places), so the
 * display, the arm planner's base and the law itself read one thigh, and no
 * reader searches a leg's swivel.
 * Parameter props: The legs' posture, the span, its instants and the entry.
 * Returns: The stamp of a second's seeds on a posture's leg goals.
 */
export function trajectoryHumanLegs(
  props: ITrajectoryHumanLegsProps,
): TrajectoryHumanLegsSeeded {
  const entered: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
  for (const limb of LEGS) {
    const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
      props.body,
      props.entry,
      limb,
    );
    if (seed !== null) entered[limb] = seed;
  }
  const swivels: TrajectoryLimbSwivelsReader = trajectoryLimbSwivelsSwivels({
    body: props.body,
    // The legs' goals alone, with the root and the trunk that carry them: a
    // knot fits no arm, and reads no bone an arm goal places.
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = props.posture(seconds);
      return { ...posture, limbs: legsOf(posture) };
    },
    limbs: LEGS,
    span: props.span,
    ...(props.instants === undefined ? {} : { instants: props.instants }),
    entry: entered,
  });

  return (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieMotionHumanPosture => {
    if (
      LEGS.every(
        (limb: AutoMovieHumanLimb): boolean =>
          posture.limbs[limb] === undefined,
      )
    )
      return posture;
    const seeds: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> =
      swivels(seconds);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const limb of LEGS) {
      const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
      const seed: IAutoMovieSwivelSeed | undefined = seeds[limb];
      if (goal !== undefined && seed !== undefined)
        limbs[limb] = { ...goal, seed };
    }
    return { ...posture, limbs };
  };
}

/*
 * The legs a trajectory fits.
 */
const LEGS: readonly AutoMovieHumanLimb[] = ["leftLeg", "rightLeg"];

/*
 * A posture's leg goals alone.
 */
function legsOf(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture["limbs"] {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of LEGS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
    if (goal !== undefined) limbs[limb] = goal;
  }
  return limbs;
}
