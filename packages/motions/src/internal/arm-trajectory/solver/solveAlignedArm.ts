import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { ISolved } from "../human-arm-trajectory/ISolved";
import type { solve } from "../human-arm-trajectory/solve";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAlignedArmTrial } from "./IAlignedArmTrial";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { prepareReadHumanArmTrajectoryAdmission } from "./prepareReadHumanArmTrajectoryAdmission";
import { readHumanArmRestInside } from "./readHumanArmRestInside";
import { sameArmTrial } from "./sameArmTrial";

/**
 * Retain successive solutions of one native trial's arm group. Rebuild its
 * complete constraints and re-admit the original interpolant before use.
 * The caller still reads every live target and publishes its own handover.
 */
export function solveAlignedArm(
  trial: IAlignedArmTrial,
  read: IHumanArmLaidTrajectoryRead,
  group: string,
  stretches: boolean,
  fresh: () => ReturnType<typeof solve>,
): ReturnType<typeof solve> {
  function discard(): void {
    delete trial.checks;
    trial.mode = "discard";
  }
  if (trial.mode === "discard") return fresh();
  if (
    (trial.group !== undefined && trial.group !== group) ||
    read.pace === undefined ||
    read.problem.material !== undefined ||
    read.problem.arms.length !== 1 ||
    read.context.material !== undefined ||
    read.context.times !== read.problem.times
  ) {
    discard();
    return fresh();
  }
  if (trial.mode === "check") {
    const accepted = trial.checks?.shift()?.(read, stretches);
    if (accepted === undefined) {
      discard();
      return fresh();
    }
    if (!trial.checks?.length) delete trial.checks;
    return { success: true, value: accepted };
  }
  trial.group = group;
  const result = fresh();
  if (
    !result.success ||
    result.warnings?.length ||
    result.value.nativeRates === undefined ||
    result.value.state.penalty !== 0 ||
    !sameArmTrial(result.value.state.times, read.context.times)
  ) {
    discard();
    return result;
  }
  const { body } = read.problem;
  // A reader can recycle transforms. Neither freeze its objects nor keep a
  // reference into its workspace. Unsupported records stay on the fresh path.
  let snapshot: ReturnType<typeof inputs>;
  try {
    snapshot = structuredClone(inputs(read, stretches));
  } catch {
    discard();
    return result;
  }
  const rates = structuredClone(result.value.nativeRates);
  const x = result.value.state.x.map((arm) => arm.map((row) => [...row]));
  // Partner admission can insert a knot and solve the same group again.
  // The real placement must consume each refinement on its own grid.
  (trial.checks ??= []).push((next, stretch): ISolved | undefined => {
    if (
      next.problem.body !== body ||
      !sameArmTrial(snapshot, inputs(next, stretch)) ||
      readHumanArmRestInside(next.context, next.problem) !== undefined
    ) return undefined;
    const bounded = prepareBoundedHumanArmKnotRates(next.context);
    const current = bounded(x);
    if (!sameArmTrial(rates, current)) return undefined;
    const admit = prepareReadHumanArmTrajectoryAdmission(next.context, next.context.times, next.evaluate);
    const checked = admit(x, current);
    if (!(checked.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE))
      return undefined;
    return prepareHumanArmTrajectorySolved(next.context, bounded)(x, current);
  });
  return result;
}

// A single arm has no grasp or crossed-arm allowance reading problem.ratio.
// With the original full grid and no warm seed, no extra layout is requested.
function inputs(read: IHumanArmLaidTrajectoryRead, stretches: boolean) {
  const { times, bases, arms } = read.problem;
  return {
    stretches,
    mirrored: read.mirrored,
    pace: read.pace,
    times,
    bases,
    arms,
    x: read.x,
    worst: read.evaluation?.worst,
    placement: read.evaluation?.placement,
  };
}
