import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { ISolved } from "../human-arm-trajectory/ISolved";
import { prepareHumanArmTrajectoryLay } from "../kinematics/prepareHumanArmTrajectoryLay";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { layHumanArmAccelerationPlateau } from "./layHumanArmAccelerationPlateau";
import { prepareHumanArmTrajectoryRateProjection } from "./prepareHumanArmTrajectoryRateProjection";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { projectHumanArmSwingTangents } from "./projectHumanArmSwingTangents";

/**
 * A straight wrist path can demand a sudden elbow turn even when the
 * probes meet their pace. Try the lay's joint arc on just those free
 * transports. Preserve every site and the approach to a material point.
 * A different path must pass the whole original model on the same clock.
 */
export function repairHumanArmFreeTiming(
  read: IHumanArmLaidTrajectoryRead,
  path?: IHumanArmTrajectoryReading,
  projected?: IHumanArmTrajectoryKnotRates,
  bounded = prepareBoundedHumanArmKnotRates(read.context),
): ISolved | undefined {
  const { context } = read;
  const { x, evaluation } = path ?? read;
  if (context.still || context.n < 3 || evaluation === undefined ||
      context.material !== undefined) return undefined;
  const { times, sites } = context;
  const ends: number[] = [0];
  for (let k = 1; k < context.n; ++k)
    if (k === context.n - 1 || sites.some((arm) => arm[k] !== undefined))
      ends.push(k);
  if (ends.length === context.n) return undefined;
  const span = times.at(-1)! - times[0]!;
  const exceeded = new Set<number>();
  const required = prepareHumanArmContinuousDuration(
    context, () => projected ?? (x === read.x ? read.rates : undefined) ?? bounded(x),
  )(x, (index) => exceeded.add(index));
  if (!(required > span)) return undefined;
  const changed: boolean[] = new Array<boolean>(context.n).fill(false);
  let trial: number[][][] | undefined;
  for (let i = 1; i < ends.length; ++i) {
    const from = ends[i - 1]!;
    const to = ends[i]!;
    if (to === from + 1) continue;
    let k = from;
    while (k < to && !exceeded.has(k)) ++k;
    if (k === to) continue;
    if (sites.some((arm) => [arm[from], arm[to]].some((site) =>
      site?.transportContact || site?.touch || site?.skinDistance !== undefined,
    ))) continue;
    const { poses } = prepareHumanArmTrajectoryLay(
      { context, read: read.problem, times, x }, from, to, false,
    )([]);
    if (poses === undefined) continue;
    trial ??= x.map((arm) => arm.slice());
    for (const [a, arm] of trial.entries())
      for (let j = from + 1; j < to; ++j) arm[j] = poses[a]![j - from - 1]!;
    changed.fill(true, from + 1, to);
  }
  if (trial === undefined) return undefined;
  const rates = bounded(trial);
  const duration = prepareHumanArmContinuousDuration(context, () => rates);
  if (!(duration(trial) <= span)) {
    // The joint lay's minimum-jerk clock may still exceed the elbow's
    // acceleration. Only free runs long enough for two ramps per half
    // can redistribute it without moving a site or its shared rates.
    let retried = false;
    for (let i = 1; i < ends.length; ++i) {
      const from = ends[i - 1]!;
      const to = ends[i]!;
      if (!changed[from + 1] || to - from < 4) continue;
      layHumanArmAccelerationPlateau(times, from, to, trial, rates);
      retried = true;
    }
    if (!retried) return undefined;
    projectHumanArmSwingTangents(context, trial, rates);
    prepareHumanArmTrajectoryRateProjection(context, "owned")(trial, rates);
    if (!(duration(trial) <= span)) return undefined;
  }
  const checked = read.evaluate(trial, { reading: evaluation, laid: changed });
  if (!(checked.worst.value <=
    HUMAN_ARM_TRAJECTORY_TOLERANCE))
    return undefined;
  return prepareHumanArmTrajectorySolved(context, bounded)(trial, rates);
}
