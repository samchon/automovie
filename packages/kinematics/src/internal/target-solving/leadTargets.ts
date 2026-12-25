import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { tellWork } from "../leg-solving/tellWork";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { turnStrikes } from "../strike-resolving/turnStrikes";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITarget } from "./ITarget";
import { assumeApproaches } from "./assumeApproaches";
import { findTargets } from "./findTargets";
import { fitRates } from "./fitRates";
import { layApproaches } from "./layApproaches";
import { planApproaches } from "./planApproaches";
import { poseTarget } from "./poseTarget";
import { rankTargets } from "./rankTargets";
import { straightWays } from "./straightWays";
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
 * pose is solved. The striking body keeps its declared way, and the struck one gets its departure.
 *
 * Without such a target the movement stays as it is. A target that finds no pose is told at its statement
 * and left out, and each further part that finds nothing leaves what was there before it.
 *
 * @param start The movement with everything that earlier steps have finished.
 */
export function leadTargets(
  declared: ITimed,
  start: IMovement,
  step: number,
): ILed {
  const found: readonly ITarget[] = findTargets(declared, step);
  if (found.length === 0)
    return {
      timed: declared,
      movement: start,
      targets: [],
      plans: [],
      assumed: [],
    };
  const { passes, staging } = declared;
  /** What a part of this pass has made, or what was there before it. */
  const madeOr = <Value>(
    answer: IAutoMovieStagingResult<Value, unknown>,
    before: Value,
  ): Value =>
    valueOrBefore(
      passes,
      ["bodies", declared.steps[step]!.stretches[0]!.body],
      answer,
      before,
    );
  const timed: ITimed = madeOr(
    turnStrikes(
      declared,
      start,
      found.flatMap(({ statements }) => statements),
    ),
    declared,
  );
  const ranks: readonly number[] = rankTargets(timed.reads, found, timed.staging);
  const weighed = madeOr(
    weighTargets(
      timed,
      start,
      step,
      found.map(({ second }) => second),
    ),
    new Map(),
  );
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
      const one: ReturnType<typeof poseTarget> = tellWork(
        staging.staging.id,
        "pose",
        target.statements.length === 1
          ? staging.statements[target.statements[0]!]!.address
          : null,
        () =>
          poseTarget(
            timed,
            movement,
            target,
            targets,
            solved,
            weighed.get(target.second) ?? [],
          ),
      );
      if (!one.success)
        one.errors.forEach((finding) =>
          passes.tell(placeFinding(staging, target.statements[0]!, finding)),
        );
      if (!one.success || one.value === null) continue;
      posed.push(one.value);
      solved.push(one.value.knot);
    }
    targets = posed.sort((a, b) => a.second - b.second);
    plans = planApproaches(timed, step, targets);
    madeOr(lay(), null);
  }

  const fitted: IPosedTarget[] = [...targets];
  for (const index of targets.keys()) {
    const one = madeOr(fitRates(timed, movement, targets, plans, index), {
      target: targets[index]!,
      plans,
    });
    fitted[index] = one.target;
    ({ plans } = one);
  }
  if (fitted.some((one, index) => one !== targets[index])) {
    targets = fitted;
    madeOr(lay(), null);
  }
  // Each laying writes the movement itself, so the answer here is the one that is there already.
  madeOr(
    straightWays(timed, movement, targets, plans, (poses) => {
      passed = poses;
      const laid: IAutoMovieStagingResult<null> = lay();
      return laid.success ? { success: true, value: movement } : laid;
    }),
    movement,
  );
  const assumed = madeOr(
    assumeApproaches(timed, movement, targets, plans),
    [],
  );
  release();
  return {
    timed,
    movement,
    targets,
    plans,
    assumed: [...assumed, ...beyond],
  };
}

/** The movement through the targets of one step. */
interface ILed {
  /** The staging in which each strike is turned along its push. */
  readonly timed: ITimed;

  readonly movement: IMovement;

  /** The targets with their poses, in order of time. */
  readonly targets: readonly IPosedTarget[];

  /** When each freedom sets off for each of them. */
  readonly plans: readonly IApproachPlan[];

  /** What was decided for the author. */
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}
