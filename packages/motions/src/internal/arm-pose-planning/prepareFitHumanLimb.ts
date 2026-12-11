import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanContactFreedom } from "../../authoring/AutoMovieMotionHumanContactFreedom";
import { humanContactFreedomAxis } from "../contact-freedom/humanContactFreedomAxis";
import type { HumanLimbFitPolicy } from "../limb-chain-placement/HumanLimbFitPolicy";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { HumanLimbVanishedRefusal } from "../limb-chain-placement/HumanLimbVanishedRefusal";
import { prepareAdmitHumanLimbGoal } from "../limb-chain-placement/prepareAdmitHumanLimbGoal";
import { prepareAdmitHumanLimbReach } from "../limb-chain-placement/prepareAdmitHumanLimbReach";
import { prepareSolveHumanLimbFit } from "../limb-chain-placement/prepareSolveHumanLimbFit";

/**
 * The fit of one limb by the engine's two-bone solver; with a contact, the
 * end joint is re-aimed until the contact stays put, within
 * `refineHumanLimbSocketContact.TOLERANCE`, under the rotation the limb actually reached
 * (`HumanFoot.heelOff`), and a foot's toes take back the pitch that fit lost.
 * The re-aim is a fixed-point iteration with Anderson's mixing of depth three
 * (Anderson 1965, "Iterative procedures for nonlinear integral equations", J.
 * ACM 12; Walker and Ni 2011, SIAM J. Numer. Anal. 49), at most
 * `refineHumanLimbSocketContact.PASSES` fits per phase. A goal attached to a
 * bone (`on`) is first carried into
 * the world by that bone as the pose being fitted places it, so whatever
 * moved the bone before the fit (a trunk joint, a layer, a transition offset)
 * moves the goal with it. An arm fitted after the other arm (one whose goal
 * rides the other, `orderHumanLimbs`) keeps clear of it too; two arms with
 * goals that ride neither are fitted as one coupled problem
 * (`HumanLimbPair`), each first on its own with the other only a coming wrist
 * (`rival`). An arm keeps clear of the other bodies its goal names
 * (`HumanPosture.IGoal.clear`) and of the ones it lays the hand on (`rests`).
 * A left limb is fitted as the right limb in the mirror image of its world
 * (the pose, the goal, the colliders it keeps clear of and the other arm) and
 * mirrored back, so a mirrored posture's fit is the mirror of the original's
 * to the bit: the solver's rounding is not sign-symmetric, and each side
 * solved on its own parted them by up to 6.4e-14 degrees.
 *
 * With `near`, the fit continues a nearby one (`IAutoMovieSwivelNear`): every
 * pass refines that seed instead of sweeping the swivel. The seed returned is
 * the kept pass's, in the frame the limb is solved in (a left limb's in its
 * mirror image), which is the frame a `near` for the same limb is read in.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Parameter policy: The ordinary fit, or an owned continuous curve's current
 * hinged correction (`HumanLimbFitPolicy`).
 * Returns: The reader, at the pose before the fit, its goal, attached or not,
 * the arms already placed, whose room the arm keeps, where the other arm's
 * wrist will be, while it is still to be fitted, and a nearby fit of the same
 * limb to continue (omitted, the fit is solved cold), of the pose with the limb
 * fitted, and the seed that continues it.
 * When a continued arm's arc of swivels admitting the
 * hand's asked turn vanished (`IAutoMovieSwivelSeed.vanished`); a `parameter`
 * refusal on `<limb>.<field>` for a goal with a coordinate that is not
 * finite (`prepareAdmitHumanLimbGoal`); a `reach` refusal on `<limb>.point` for
 * an exact goal past the limb's reach (`prepareAdmitHumanLimbReach`).
 */
export function prepareFitHumanLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  policy: HumanLimbFitPolicy = "ordinary",
): (
  pose: IAutoMoviePose,
  attached: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival?: IAutoMovieVector3,
  near?: IAutoMovieSwivelNear,
) => IAutoMovieSeededChainFit {
  const admitGoal: ReturnType<typeof prepareAdmitHumanLimbGoal> =
    prepareAdmitHumanLimbGoal(limb);
  const admitReach: ReturnType<typeof prepareAdmitHumanLimbReach> =
    prepareAdmitHumanLimbReach(body, limb);
  const solve: ReturnType<typeof prepareSolveHumanLimbFit> =
    prepareSolveHumanLimbFit({ body, limb, policy, frame: "world" });
  return (
    pose: IAutoMoviePose,
    attached: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    rival?: IAutoMovieVector3,
    near?: IAutoMovieSwivelNear,
  ): IAutoMovieSeededChainFit =>
    rolled(
      requireHumanValidation(admitReach(pose, admitGoal(attached))),
      (goal: IAutoMovieHumanLimbGoal): IAutoMovieSeededChainFit =>
        solve({ pose, goal, placed, rival, near }),
    );
}

/**
 * A fit of a goal whose hand may turn freely about an axis
 * (`IAutoMovieHumanLimbGoal.freedom`, `humanContactFreedomAxis`): where no
 * swivel takes the asked turn (`IAutoMovieSwivelSeed.unreached`), the asked
 * rotation is turned about that axis, within its bounds, to the nearest
 * twist some swivel takes, read coarse to fine: every `ROLL_STEP` degrees
 * either way, nearest first, the first taken one then bisected against its
 * untaken neighbour to the angle a joint is resolved to
 * (`AutoMovieEngineRomTolerance`). A goal with no free axis, one whose
 * asked turn is taken, and one no twist reaches are fitted as asked. The
 * arm planner reads the same freedom (`humanContactFreedomHeld`), so the
 * fit seeds it with an arm it need not pull off a clamp.
 * Parameter attached: The goal.
 * Parameter run: The fit of a goal.
 * Returns: The fit.
 */
function rolled(
  attached: IAutoMovieHumanLimbGoal,
  run: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieSeededChainFit,
): IAutoMovieSeededChainFit {
  const free: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
    humanContactFreedomAxis(attached.freedom);
  const asked: IAutoMovieQuaternion | undefined = attached.rotation;
  // A preferred turn (a slab's bias, a foot heel down) is tried first and
  // kept when some swivel takes it; otherwise the search runs as asked.
  if (free?.start !== undefined && free.start !== 0 && asked !== undefined) {
    const preferred: IAutoMovieHumanLimbGoal = {
      ...attached,
      rotation: AutoMovieEngineQuaternion.multiply(
        asked,
        AutoMovieEngineQuaternion.prepareAxisAngle(free.axis)(free.start),
      ),
    };
    const biased: IAutoMovieSeededChainFit = run(preferred);
    if (biased.seed?.unreached !== true) return biased;
  }
  const first: IAutoMovieSeededChainFit = run(attached);
  if (
    free === undefined ||
    asked === undefined ||
    first.seed?.unreached !== true
  )
    return first;
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(free.axis);
  function at(turn: number): IAutoMovieSeededChainFit | undefined {
    try {
      const fitted: IAutoMovieSeededChainFit = run({
        ...attached,
        rotation: AutoMovieEngineQuaternion.multiply(asked!, about(turn)),
      });
      return fitted.seed?.unreached === true ? undefined : fitted;
    } catch (error: unknown) {
      if (error instanceof HumanLimbVanishedRefusal) return undefined;
      throw error;
    }
  }
  for (let step: number = ROLL_STEP; step <= 180; step += ROLL_STEP)
    for (const sign of [1, -1]) {
      // Half a turn either way is one twist, read once; a turn past the
      // freedom's bounds is no free turn.
      if (step === 180 && sign < 0) continue;
      if (sign * step < free.from || sign * step > free.to) continue;
      let found: IAutoMovieSeededChainFit | undefined = at(sign * step);
      if (found === undefined) continue;
      let reached: number = sign * step;
      let missed: number = sign * (step - ROLL_STEP);
      while (Math.abs(reached - missed) > AutoMovieEngineRomTolerance) {
        const middle: number = (reached + missed) / 2;
        const fitted: IAutoMovieSeededChainFit | undefined = at(middle);
        if (fitted === undefined) missed = middle;
        else {
          reached = middle;
          found = fitted;
        }
      }
      return found;
    }
  return first;
}

/**
 * The coarse step of the free twist's search (`rolled`), degrees.
 */
const ROLL_STEP: number = 15;
