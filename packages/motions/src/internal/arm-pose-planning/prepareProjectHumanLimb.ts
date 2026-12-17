import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanContactFreedom } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanContactFreedom";
import { prepareHumanArmObstacles } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { HUMAN_CONTACT_TURN_STEP } from "../contact-freedom/HUMAN_CONTACT_TURN_STEP";
import { humanContactFreedomAxis } from "../contact-freedom/humanContactFreedomAxis";
import { prepareCylinderWrist } from "../contact-freedom/prepareCylinderWrist";
import type { HumanLimbFitPolicy } from "../limb-chain-placement/HumanLimbFitPolicy";
import type { IHumanLimbTrials } from "../limb-chain-placement/IHumanLimbTrials";
import { prepareSolveHumanLimbFit } from "../limb-chain-placement/prepareSolveHumanLimbFit";

/** Project a finite model goal. The caller admits authored inputs and checks continuation. */
export function prepareProjectHumanLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  policy: HumanLimbFitPolicy = "ordinary",
): (
  pose: IAutoMoviePose,
  attached: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival?: IAutoMovieVector3,
  near?: IAutoMovieSwivelNear,
  trials?: IHumanLimbTrials,
) => IAutoMovieSeededChainFit {
  const solve: ReturnType<typeof prepareSolveHumanLimbFit> =
    prepareSolveHumanLimbFit({ body, limb, policy, frame: "world" });
  let readSeed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined;
  let readReplay: ReturnType<typeof preparePoseBones> | undefined;
  let overshoot: ReturnType<typeof prepareHumanArmOvershoot> | undefined;
  return (
    pose: IAutoMoviePose,
    attached: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    rival?: IAutoMovieVector3,
    near?: IAutoMovieSwivelNear,
    trials?: IHumanLimbTrials,
  ): IAutoMovieSeededChainFit => {
    const shared: IHumanLimbTrials | undefined = trials ??
      (attached.freedom !== undefined && attached.freedom.type !== "fixed" &&
        attached.rotation !== undefined ? {} : undefined);
    const fitted: IAutoMovieSeededChainFit = rolled(
      attached,
      (goal: IAutoMovieHumanLimbGoal): IAutoMovieSeededChainFit =>
        solve({ pose, goal, placed, rival, near, trials: shared }),
    );
    if (policy !== "key" || near !== undefined || fitted.unseeded !== "alternative" ||
        attached.seed !== undefined || attached.reference !== undefined ||
        attached.elbow === "placed" || attached.clearance !== undefined ||
        attached.on !== undefined || attached.bendPlaced || attached.family !== undefined ||
        attached.freedom !== undefined || attached.planted || attached.touch ||
        attached.contact !== undefined || attached.limits !== undefined ||
        attached.clear !== undefined || attached.clearExternal !== undefined ||
        attached.clearanceOn !== undefined || attached.rests !== undefined ||
        attached.restsOwn !== undefined)
      return fitted;
    // The selected bend can miss its exact replay while a neighbouring
    // hinge fits. Continue its branch on the original posed base. A key
    // without a legal replay at the requested point stays unseeded.
    readSeed ??= prepareReadHumanLimbSeed(body, limb);
    const seed: IAutoMovieSwivelSeed | null = readSeed(fitted.pose);
    if (seed === null) return fitted;
    const continued: IAutoMovieSeededChainFit = solve({
      pose,
      goal: attached,
      placed,
      rival,
      trials: shared,
      near: { ...seed, tolerance: AutoMovieCoreRomTolerance },
    });
    if (continued.seed === null || continued.seed.branch !== seed.branch ||
        continued.seed.vanished || continued.seed.unreached ||
        (continued.value?.overshoot ?? 0) > 0)
      return fitted;
    // The replay needs the lower joint, effector and placed obstacles.
    // Include the fitted arm itself if the caller explicitly listed it.
    const { upper, lower, effector } = body.chains[limb]!.chain;
    readReplay ??=
      preparePoseBones(body, [...body.reads[limb][1].requested, upper, lower]);
    const shown: IAutoMovieResolvedBones = readReplay(continued.pose);
    const end: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[effector]]!;
    if (AutoMovieCoreVector3.distance(end.worldPosition, attached.point) >
        AutoMovieCoreFilmTolerance.REFINEMENT ||
        (attached.rotation !== undefined &&
          AutoMovieCoreQuaternion.angle(end.worldRotation, attached.rotation) >
            AutoMovieCoreRomTolerance * Math.PI / 180))
      return fitted;
    if (limb === "leftArm" || limb === "rightArm") {
      const side: AutoMovieHumanSide = limb === "leftArm" ? "left" : "right";
      const obstacles = prepareHumanArmObstacles(body, placed)(shown);
      overshoot ??= prepareHumanArmOvershoot(body, side);
      const room = overshoot(obstacles, rival, attached.bend);
      if (
        room(shown[AutoMovieCoreBoneIndex[lower]]!.worldPosition, end.worldPosition) >
        0
      )
        return fitted;
    }
    return continued;
  };

  /**
   * A fit of a goal whose hand may turn freely about an axis
   * (`IAutoMovieHumanLimbGoal.freedom`, `humanContactFreedomAxis`): where no
   * swivel takes the asked turn (`IAutoMovieSwivelSeed.unreached`), the asked
   * rotation is turned about that axis, within its bounds, to the nearest
   * twist some swivel takes, read coarse to fine: every `stepDegrees` degrees
   * either way, nearest first, the first taken one then bisected against its
   * untaken neighbour to the angle a joint is resolved to
   * (`AutoMovieCoreRomTolerance`). A goal with no free axis, one whose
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
    const stepDegrees: number = HUMAN_CONTACT_TURN_STEP;
    const free: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
      humanContactFreedomAxis(attached.freedom);
    const asked: IAutoMovieQuaternion | undefined = attached.rotation;
    const cylinder: boolean =
      attached.freedom?.type === "cylinder" && attached.contact !== undefined;
    function unavailable(fit: IAutoMovieSeededChainFit): boolean {
      return fit.seed?.unreached === true ||
        (cylinder && policy === "key" &&
          (fit.seed === null || (fit.value?.error ??
            0) > AutoMovieCoreRomTolerance ||
            (fit.value?.overshoot ?? 0) > 0)) ||
        (policy === "key" && fit.unseeded === "alternative");
    }
    // A preferred turn (a slab's bias, a foot heel down) is tried first and
    // kept when some swivel takes it; otherwise the search runs as asked.
    if (free === undefined || asked === undefined) return run(attached);
    // A ring follows its rim. A slab or cone, like a bar, fixes the
    // material point even when the very first trial uses the bias.
    function prepareRoll(
      rotation: IAutoMovieQuaternion,
      axis: IAutoMovieVector3,
    ): (turn: number) => IAutoMovieHumanLimbGoal {
      if (attached.contact !== undefined &&
          (cylinder ||
            attached.freedom?.type === "slab" ||
            attached.freedom?.type === "cone"))
        return prepareCylinderWrist(attached, rotation, attached.contact, axis);
      return turnGoal(rotation, AutoMovieCoreQuaternion.prepareAxisAngle(axis));
    }
    let rolledGoal: ReturnType<typeof prepareRoll> | undefined;
    if (free.start !== undefined && free.start !== 0) {
      rolledGoal = prepareRoll(asked, free.axis);
      const biased: IAutoMovieSeededChainFit = run(rolledGoal(free.start));
      if (!unavailable(biased)) return biased;
    }
    const first: IAutoMovieSeededChainFit = run(attached);
    if (!unavailable(first)) return first;
    const roll: ReturnType<typeof prepareRoll> = rolledGoal ??
      prepareRoll(asked, free.axis);
    function turnGoal(
      rotation: IAutoMovieQuaternion,
      about: (degrees: number) => IAutoMovieQuaternion,
    ): (turn: number) => IAutoMovieHumanLimbGoal {
      return (turn: number): IAutoMovieHumanLimbGoal => ({
        ...attached,
        rotation: AutoMovieCoreQuaternion.multiply(rotation, about(turn)),
      });
    }
    function at(turn: number): IAutoMovieSeededChainFit | undefined {
      // The preferred turn was already rejected by unavailable above.
      if (turn === free?.start) return undefined;
      const fitted: IAutoMovieSeededChainFit = run(roll(turn));
      return unavailable(fitted) ||
        ((limb === "leftArm" || limb === "rightArm") && fitted.seed?.vanished === true)
        ? undefined : fitted;
    }
    for (let step: number = stepDegrees; step <= 180; step += stepDegrees)
      for (const sign of [1, -1]) {
        // Half a turn either way is one twist, read once; a turn past the
        // freedom's bounds is no free turn.
        if (step === 180 && sign < 0) continue;
        if (sign * step < free.from || sign * step > free.to) continue;
        let found: IAutoMovieSeededChainFit | undefined = at(sign * step);
        if (found === undefined) continue;
        let reached: number = sign * step;
        let missed: number = sign * (step - stepDegrees);
        while (Math.abs(reached - missed) > AutoMovieCoreRomTolerance) {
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
}
