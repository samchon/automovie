import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
} from "@automovie/core";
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
import { prepareCylinderWrist } from "../contact-freedom/prepareCylinderWrist";
import type { HumanLimbFitPolicy } from "../limb-chain-placement/HumanLimbFitPolicy";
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
) => IAutoMovieSeededChainFit {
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
      attached,
      (goal: IAutoMovieHumanLimbGoal): IAutoMovieSeededChainFit =>
        solve({ pose, goal, placed, rival, near }),
    );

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
    const stepDegrees: number = 15;
    const free: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
      humanContactFreedomAxis(attached.freedom);
    const asked: IAutoMovieQuaternion | undefined = attached.rotation;
    const cylinder: boolean =
      attached.freedom?.type === "cylinder" && attached.contact !== undefined;
    function unavailable(fit: IAutoMovieSeededChainFit): boolean {
      return fit.seed?.unreached === true ||
        (cylinder && policy === "key" &&
          (fit.seed === null || (fit.value?.error ?? 0) > AutoMovieCoreRomTolerance ||
            (fit.value?.overshoot ?? 0) > 0)) ||
        (policy === "key" && fit.unseeded === "alternative");
    }
    // A preferred turn (a slab's bias, a foot heel down) is tried first and
    // kept when some swivel takes it; otherwise the search runs as asked.
    if (free?.start !== undefined && free.start !== 0 && asked !== undefined) {
      const preferred: IAutoMovieHumanLimbGoal = {
        ...attached,
        rotation: AutoMovieCoreQuaternion.multiply(
          asked,
          AutoMovieCoreQuaternion.prepareAxisAngle(free.axis)(free.start),
        ),
      };
      const biased: IAutoMovieSeededChainFit = run(preferred);
      if (!unavailable(biased)) return biased;
    }
    const first: IAutoMovieSeededChainFit = run(attached);
    if (
      free === undefined ||
      asked === undefined ||
      !unavailable(first)
    )
      return first;
    const rolledGoal: (turn: number) => IAutoMovieHumanLimbGoal = cylinder
      ? prepareCylinderWrist(attached, asked, attached.contact!, free.axis)
      : turnGoal(asked, AutoMovieCoreQuaternion.prepareAxisAngle(free.axis));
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
      const fitted: IAutoMovieSeededChainFit = run(rolledGoal(turn));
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
