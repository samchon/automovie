import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IGivenBound } from "./IGivenBound";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRing } from "./IMomentRing";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentSolution } from "./IMomentSolution";
import type { MomentAnswer } from "./MomentAnswer";
import { classifyRows } from "./classifyRows";
import { earlyMoments } from "./earlyMoments";
import { holdRows } from "./holdRows";
import { loosenRows } from "./loosenRows";
import { ringFinding } from "./ringFinding";
import { shiftMoments } from "./shiftMoments";
import { solveShares } from "./solveShares";
import { unsettledFinding } from "./unsettledFinding";
import { yieldingEdge } from "./yieldingEdge";

/** Share of the tolerance that the slack of all edges on one way adds up to. */
const SLACK_SHARE = 1 / 1024;

/**
 * The seconds of one plan, with what contradicts itself in it.
 *
 * Bounds that exclude each other are met but for one, which is left out and told, and the plan
 * is solved again. Each such solve leaves out one side of one duration more, so they end.
 *
 * A moment that is counted back from one that an event or a call-off decided may be due
 * before the present second. It cannot be made up for, so its duration asks nothing any
 * more and the moment comes as early as it still may. The first plan has no such second.
 *
 * @param ground What the staging says, by `prepareGround`.
 * @param asking What the plan asks for, by `prepareAsking`.
 */
export function solvePlan(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  plan: IMomentPlan,
  asking: IMomentAsking,
): IMomentSolution {
  const { moments, durations, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const { never }: IMomentAsking = asking;
  const rows: readonly IMomentRow[] = classifyRows(props, ground, asking);
  const held: readonly IMomentRow[] = holdRows(rows, plan.before, tolerance);
  const late: Set<number> = new Set(plan.late);
  const isBack = ({ duration, upper }: IMomentEdge): boolean => {
    if (duration < 0 || late.has(duration)) return false;
    const bound: IAutoMovieResolvedDuration = durations[duration];
    return upper === true && bound.most < 0 && ground.own[duration];
  };
  const early: ReadonlySet<number> = earlyMoments(moments, plan, never);
  const given: IGivenBound[] = [...plan.given];
  for (const moment of early) {
    const second: number | null = plan.seconds[moment];
    if (second === null) continue;
    const edge: IMomentEdge = {
      from: 0,
      to: 0,
      least: -second,
      share: 0,
      duration: -1,
      tail: 0,
      head: moment,
    };
    given.push({
      duration: -1,
      from: 0,
      to: moment,
      side: null,
      finding: ringFinding(
        props,
        plan,
        { edges: [edge], least: -second, share: 0 },
        false,
        null,
      ),
    });
  }
  const told: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [
    ...plan.told,
  ];
  const toldReasons: Set<string> = new Set(told.map(({ reason }) => reason));
  const tell = (
    finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
  ): void => {
    if (!toldReasons.has(finding.reason)) {
      toldReasons.add(finding.reason);
      told.push(finding);
    }
  };
  let floor: number = plan.now ?? 0;
  let slack: number = (tolerance *
    SLACK_SHARE) /
    never.filter((
    gone: boolean,
  ): boolean => !gone).length;
  const declared: number = props.declared ?? durations.length;
  for (;;) {
    const network: IMomentNetwork = {
      rows: loosenRows(
        held.filter(
          ({ duration }: IMomentRow): boolean => !late.has(duration) && !plan.passed.has(duration),
        ),
        given,
        durations,
        declared,
        tolerance,
      ),
      seconds: plan.seconds,
      never,
      floor,
      early,
      proved: plan.now !== null,
      tolerance,
      slack,
    };
    const answer: MomentAnswer = solveShares(network, moments);
    if (answer.type === "found") {
      if (!answer.settled) tell(unsettledFinding("open", tolerance));
      const seconds: Float64Array = shiftMoments(
        network,
        moments,
        answer.seconds,
        answer.giving,
      );
      return {
        seconds: seconds.map((second: number, moment: number): number =>
          never[moment] ? Infinity : second,
        ),
        rows,
        late,
        wishes: new Map(),
        given,
        told,
      };
    }
    if (answer.type === "coarse") {
      tell(unsettledFinding("coarse", tolerance));
      // A positive tolerance divided among the rows can underflow.
      slack = Math.max(answer.required ?? 0, Number.MIN_VALUE, slack * 2);
      continue;
    }
    const { edges }: IMomentRing = answer.ring;
    const back: readonly IMomentEdge[] = plan.now !== null && edges.some((
      { duration }: IMomentEdge,
    ): boolean => duration === -1)
      ? edges.filter(isBack)
      : [];
    for (const { duration } of back) late.add(duration);
    if (back.length > 0) continue;
    const left: IMomentEdge | null = yieldingEdge(
      durations,
      edges,
      declared,
    );
    const finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> = ringFinding(
      props,
      plan,
      answer.ring,
      answer.split,
      left,
    );
    if (left === null) {
      // Nothing but stated seconds and the floor is on the ring, so the floor gives way.
      tell(finding);
      floor -= answer.ring.least;
      continue;
    }
    const isNeed: boolean = left.duration < 0;
    const duration: number = isNeed ? -2 - left.duration : left.duration;
    const { from, to }: IAutoMovieResolvedDuration = durations[duration];
    given.push({
      duration,
      from,
      to,
      side: isNeed ? null : left.upper ? "most" : "least",
      finding,
    });
  }
}
