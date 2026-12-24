import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsStagingReporting } from "@automovie/kinematics";

import type { IApproachPlan } from "./IApproachPlan";
import type { IMovement } from "./IMovement";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITarget } from "./ITarget";
import type { ITimed } from "./ITimed";
import { askStrikes } from "./askStrikes";
import { assumeApproaches } from "./assumeApproaches";
import { findTargets } from "./findTargets";
import { fitRates } from "./fitRates";
import { holdFindings } from "./holdFindings";
import { layApproaches } from "./layApproaches";
import { planApproaches } from "./planApproaches";
import { poseTarget } from "./poseTarget";
import { rankTargets } from "./rankTargets";
import { readPose } from "./readPose";
import { straightWays } from "./straightWays";
import { turnStrikes } from "./turnStrikes";
import { weighTargets } from "./weighTargets";

/**
 * Lead what no base states through every pose that a statement asks for.
 *
 * Every target gets a pose of its own near the rest of the rig, and then each joint goes from
 * one to the next. An inner point is led first, so an outer one finds its way there. Speeds
 * at the targets come behind them, because they are measured against the ways without them. A way that
 * shall be straight in space is drawn to its line last, from where all of this has led it.
 *
 * Each pose hears from the first solve on what bears its body, so none is found that would tip over
 * and has to be found again.
 *
 * A strike whose struck body leaves as it is stated is turned along the push that this needs before its
 * pose is solved, and that pose tells the speed with which it has to arrive.
 *
 * Without such a target the movement stays as it is.
 *
 * @param start The movement with everything that earlier steps have finished.
 */
export function leadTargets(
  declared: ITimed,
  start: IMovement,
  step: number,
): IAutoMovieStagingResult<ILed> {
  const found: readonly ITarget[] = findTargets(declared, step);
  if (found.length === 0)
    return { success: true, value: { timed: declared, renew: () => ({ success: true, value: declared }), movement: start, targets: [], plans: [], assumed: [] } };
  const turned: ReturnType<typeof turnStrikes> = turnStrikes(
    declared,
    start,
    found.flatMap(({ statements }) => statements),
  );
  if (!turned.success) return turned;
  const { timed: facing, strikes } = turned.value;
  let timed: ITimed = facing;
  const ranks: readonly number[] = rankTargets(timed.reads, found);
  const weighed: ReturnType<typeof weighTargets> = weighTargets(
    timed,
    start,
    step,
    found.map(({ second }) => second),
  );
  if (!weighed.success) return weighed;
  let movement: IMovement = start;
  let targets: readonly IPosedTarget[] = [];
  let plans: readonly IApproachPlan[] = [];
  let passed: readonly IPassedPose[] = [];
  let beyond: ILed["assumed"] = [];
  // Only the last ways are played, so what an earlier laying tells goes with it.
  let release: () => void = () => undefined;

  const lay = (): IAutoMovieStagingResult<null> => {
    const held: ReturnType<typeof holdFindings> = holdFindings(timed);
    const laid: ReturnType<typeof layApproaches> = layApproaches(
      held.timed,
      { ...start, added: movement.added },
      targets,
      plans,
      passed,
    );
    if (!laid.success) return laid;
    ({ movement, beyond } = laid.value);
    ({ release } = held);
    return { success: true, value: null };
  };
  for (let pass: number = 0; pass <= Math.max(...ranks); ++pass) {
    const posed: IPosedTarget[] = [...targets];
    const solved: ISolvedKnot[] = targets.map(({ knot }) => knot);
    for (const [index, target] of found.entries()) {
      if (ranks[index] !== pass) continue;
      const one: ReturnType<typeof poseTarget> = poseTarget(
        timed,
        movement,
        target,
        targets,
        solved,
        weighed.value.get(target.second) ?? [],
      );
      if (!one.success) return one;
      if (one.value === null) continue;
      posed.push(one.value);
      solved.push(one.value.knot);
    }
    targets = posed.sort((a, b) => a.second - b.second);
    plans = planApproaches(timed, step, targets);
    const laid: IAutoMovieStagingResult<null> = lay();
    if (!laid.success) return laid;
  }

  const struck: IAutoMovieStagingResult<ITimed> = askStrikes(
    facing,
    movement,
    strikes,
    (second) => poseAt(movement, second),
  );
  if (!struck.success) return struck;
  timed = struck.value;
  const fitted: IPosedTarget[] = [...targets];
  for (const index of targets.keys()) {
    const one: ReturnType<typeof fitRates> = fitRates(
      timed,
      movement,
      targets,
      plans,
      index,
    );
    if (!one.success) return one;
    fitted[index] = one.value.target;
    plans = one.value.plans;
  }
  if (fitted.some((one, index) => one !== targets[index])) {
    targets = fitted;
    const laid: IAutoMovieStagingResult<null> = lay();
    if (!laid.success) return laid;
  }
  const straight: ReturnType<typeof straightWays> = straightWays(
    timed,
    movement,
    targets,
    plans,
    (poses) => {
      passed = poses;
      const laid: IAutoMovieStagingResult<null> = lay();
      return laid.success ? { success: true, value: movement } : laid;
    },
  );
  if (!straight.success) return straight;
  const assumed: ReturnType<typeof assumeApproaches> = assumeApproaches(
    timed,
    movement,
    targets,
    plans,
  );
  if (!assumed.success) return assumed;
  release();
  const renew: ILed["renew"] = (other) => {
    if (strikes.length === 0) return { success: true, value: facing };
    // What stands against a strike was told with its first pose.
    const again: ReturnType<typeof askStrikes> = askStrikes(
      { ...facing, passes: { ...facing.passes, tell: () => undefined } },
      other,
      strikes,
      (second) => poseAt(other, second),
    );
    return again.success
      ? { success: true, value: { ...again.value, passes: facing.passes } }
      : again;
  };
  return {
    success: true,
    value: {
      timed,
      renew,
      movement,
      targets,
      plans,
      assumed: [...assumed.value, ...beyond],
    },
  };

  /** All bodies as they come to a second. */
  function poseAt(
    { pieces }: IMovement,
    second: number,
  ): ReturnType<typeof readPose> {
    const { passes, staging, schedule: { seconds } } = facing;
    return readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side: second === seconds[0] ? "right" : "left",
    });
  }
}

/** The movement through the targets of one step. */
interface ILed {
  /** The staging in which each strike is asked for what its struck body needs. */
  readonly timed: ITimed;

  /** The same for the poses of another movement. */
  readonly renew: (movement: IMovement) => IAutoMovieStagingResult<ITimed>;

  readonly movement: IMovement;

  /** The targets with their poses, in order of time. */
  readonly targets: readonly IPosedTarget[];

  /** When each freedom sets off for each of them. */
  readonly plans: readonly IApproachPlan[];

  /** What was decided for the author. */
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}
