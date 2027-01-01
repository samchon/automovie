import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { coverDistance } from "./coverDistance";
import { isUnbounded } from "./isUnbounded";
import { joinCovers } from "./joinCovers";
import { maxMeetingCover } from "./maxMeetingCover";
import { missedMeeting } from "./missedMeeting";
import { readyMeeting } from "./readyMeeting";
import { standingMeeting } from "./standingMeeting";
import { undecidedMeeting } from "./undecidedMeeting";

/**
 * The first reading at which those who go can have covered the gap to a target.
 *
 * When the gap stands, only the opening and one later reading are needed.
 * Otherwise the gap and what can be covered are read at even steps, and also at each second at which
 * somebody leaves or could first arrive, since what is covered may jump there. Within the first
 * sampled bracket `[before, second]` where the residual turns non-positive, bracketed Illinois
 * regula falsi refines both concave and convex crossings to within `tolerance / 4` while
 * guaranteeing a feasible reading (`residual <= 0`). Where `enclose` bounds the gap, a span that it
 * does not exclude is halved with the earlier half first, so a crossing that opens and closes
 * between two steps is found. A half that stays open within the time tolerance, such as a touch,
 * and a span left when the halving readings are used up leave a miss undecided. Without `enclose`
 * a crossing between two readings can still be missed.
 *
 * Where there is no meeting, the reading with the least distance left stands beside the finding.
 * If an interior refinement probe fails after a feasible endpoint is already bracketed, the best
 * readable feasible endpoint is returned beside the reader error and an undecided earliest-time
 * diagnostic; an unreadable opening with no usable value returns `null`.
 */
export function findMeeting(
  props: AutoMovieKinematicsMeetingTime.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting | null> {
  const { target, goers, interval, step, tolerance }: AutoMovieKinematicsMeetingTime.IProps = props;
  const errors: StagedFinding[] = goers.flatMap(
    (goer, index: number): StagedFinding[] =>
      isUnbounded(goer)
        ? [
            stagedFinding("AutoMovieKinematicsMeetingTime.find", {
              kind: "missing",
              value: index,
              expected: "A greatest speed, a greatest change of speed or a wanted time for each that goes",
              reason: "Without any limit it covers every distance at once, and it is played so.",
              fix: "State a limit in the rig, or the time that the movement wants.",
            }),
          ]
        : [],
  );
  const warnings: StagedFinding[] = [];
  const readTarget = (second: number): ReturnType<typeof target> => {
    const res = target(second);
    if (res.warnings?.length) warnings.push(...res.warnings);
    return res;
  };
  const answer = (
    value: AutoMovieKinematicsMeetingTime.IMeeting | null,
    extraErrors: readonly StagedFinding[] = [],
  ): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting | null> => {
    const allErrors = extraErrors.length === 0 ? errors : [...errors, ...extraErrors];
    const beside = warnings.length === 0 ? {} : { warnings };
    return allErrors.length === 0 && value !== null
      ? { success: true, value, ...beside }
      : { success: false, value, errors: allErrors, ...beside };
  };

  const origin: IAutoMovieVector3 = goers.length === 1
    ? goers[0].at
    : { x: 0, y: 0, z: 0 };
  let second: number = Math.min(
    interval.end,
    Math.max(
      interval.start,
      Math.min(...goers.map(({ leaves }): number => leaves)),
    ),
  );
  let before: { readonly second: number; readonly left: number } | null = null;
  let nearest: AutoMovieKinematicsMeetingTime.IMeeting | null = null;
  let least: number = Infinity;
  let standing: ReturnType<typeof target> | undefined;
  let uncertified: boolean = false;
  const cuts: readonly number[] = props.cuts === undefined
    ? []
    : [...new Set(props.cuts)]
        .filter((cut) => cut > interval.start && cut < interval.end)
        .sort((a, b) => a - b);
  let cutCursor: number = 0;
  let previousRate: number | undefined;
  let nextReady = -Infinity;
  const boundOf = (from: number, to: number): number | null =>
    props.enclose === undefined ? null : props.enclose(from, to);
  const excluded = (bound: number | null, to: number): boolean => {
    if (bound === null) return false;
    const endSlack = to === interval.end && tolerance > 0 ? tolerance / 4 : 0;
    return bound > maxMeetingCover(goers, to, endSlack);
  };
  const unresolvedEarliest = (
    lowSecond: number,
    highSecond: number,
  ): StagedFinding =>
    stagedFinding("AutoMovieKinematicsMeetingTime.find", {
      kind: "undecided",
      value: [lowSecond, highSecond],
      expected: "A readable target across the crossing bracket",
      reason: `The target could not be read inside [${lowSecond} s, ${highSecond} s], so the earliest crossing is undecided. The feasible reading at ${highSecond} s is returned.`,
      fix: "Ensure the target is readable throughout the interval.",
    });
  // A reading already taken at the next second while halving a span.
  let pending: ReturnType<typeof target> | undefined;
  let probes: number = 0;
  for (;;) {
    const read: ReturnType<typeof target> = pending ?? standing ?? readTarget(second);
    pending = undefined;
    if (props.standing && second > interval.start) standing = read;
    if (!read.success)
      return answer(null, read.errors);
    const { at, recedes }: AutoMovieKinematicsMeetingTime.ITarget = read.value;
    const gap: number = AutoMovieGeometryMath.hypot(
      at.x - origin.x,
      at.y - origin.y,
      at.z - origin.z,
    );
    // Interpolate the actual gap. Giving everyone extra travel time at every
    // sample would advance even a meeting strictly inside the interval.
    const covered = joinCovers(goers, second, recedes);
    const left = gap - covered;
    // Only the closing boundary can prevent a meeting within the time tolerance.
    const atEnd = second === interval.end && left > 0 && tolerance > 0 &&
      // Keep the existing quarter-tolerance at the deadline. A mover
      // still waiting there cannot contribute even within that margin.
      gap <= joinCovers(goers.filter(({ leaves }) => leaves < second), second + tolerance / 4, recedes);
    if (left <= 0 || atEnd) {
      // Where what is covered jumps, no line leads there and the reading itself is the answer.
      const jumps: boolean = before !== null && goers.some((goer) => {
        const { leaves, wants } = goer;
        // The reading at departure includes a waiting mover. Just after
        // departure it must attain the arrival speed before it can meet.
        if (
          before!.second === leaves && coverDistance(goer, 0, recedes).distance === -Infinity
        )
          return true;
        return wants?.power === 0 && before!.second < leaves + wants.seconds &&
          second >= leaves + wants.seconds;
      });
      // The change of gap may overflow, including when the speed is not yet attainable.
      const change = before === null ? 0 : before.left - left;
      // Between departures the sum of attainable distances never decreases.
      // Invert the original law, including sudden readiness and wishes. A
      // departure itself still counts as waiting. Never blend the opening
      // pose into the constant target immediately after it.
      let met: number = before === null || atEnd
        ? second
        : props.standing
          ? standingMeeting(goers, recedes, gap, before.second, second)
          : jumps || change === Infinity
            ? second
            : before.second + (second - before.second) * (before.left / change);
      // Rounding a secant onto the infeasible endpoint must not turn it into a meeting.
      if (!props.standing && before !== null && !(met > before.second && met <= second))
        met = second;
      let there: IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.ITarget> = props.standing || met === second
        ? read
        : readTarget(met);
      if (!there.success) {
        return answer(
          { second, at: read.value.at },
          [...there.errors, unresolvedEarliest(before?.second ?? interval.start, second)],
        );
      }
      // Refine any non-exact moving-target crossing inside the certified bracket:
      // concave (`metLeft > 0`) refines [met, second]; convex (`metLeft < 0`) refines [before.second, met].
      if (!props.standing && before !== null && met > before.second && met < second) {
        const leftAt = (
          sampleSecond: number,
          sample: AutoMovieKinematicsMeetingTime.ITarget,
        ): number =>
          AutoMovieGeometryMath.hypot(
            sample.at.x - origin.x,
            sample.at.y - origin.y,
            sample.at.z - origin.z,
          ) - joinCovers(goers, sampleSecond, sample.recedes);
        const metLeft: number = leftAt(met, there.value);
        if (metLeft !== 0) {
          let low: number = metLeft > 0 ? met : before.second;
          let lowLeft: number = metLeft > 0 ? metLeft : before.left;
          let high: number = metLeft > 0 ? second : met;
          let highLeft: number = metLeft > 0 ? left : metLeft;
          let highRead = metLeft > 0 ? read : there;
          // Without a tolerance the bracket narrows to a few steps of its seconds, where a reading tells no more.
          const limit: number = tolerance > 0
            ? tolerance / 4
            : 4 * Number.EPSILON * Math.max(Math.abs(low), Math.abs(high));
          // Illinois regula falsi halves the stale side's weight when consecutive probes land
          // on the same side, collapsing both endpoints superlinearly into `high - low <= limit`.
          let lowWeight: number = 1;
          let highWeight: number = 1;
          let sideCount: number = 0;
          while (high - low > limit) {
            const weightedLow: number = lowWeight * lowLeft;
            const weightedHigh: number = highWeight * highLeft;
            const denom: number = weightedLow - weightedHigh;
            const middle: number = low + (high - low) / 2;
            const secant: number = denom > 0 && Math.abs(sideCount) < 4
              ? low + (high - low) * (weightedLow / denom)
              : middle;
            // A secant that leaves the bracket or overflows gives way to the middle.
            const probe: number = low < secant && secant < high ? secant : middle;
            if (probe <= low || probe >= high) break;
            const probed = readTarget(probe);
            if (!probed.success) {
              return answer(
                { second: high, at: highRead.value.at },
                [...probed.errors, unresolvedEarliest(low, high)],
              );
            }
            const probeLeft: number = leftAt(probe, probed.value);
            if (probeLeft <= 0) {
              high = probe;
              highLeft = probeLeft;
              highRead = probed;
              highWeight = 1;
              if (sideCount < 0) {
                --sideCount;
                lowWeight *= 0.5;
              } else {
                sideCount = -1;
                lowWeight = 1;
              }
            } else {
              low = probe;
              lowLeft = probeLeft;
              lowWeight = 1;
              if (sideCount > 0) {
                ++sideCount;
                highWeight *= 0.5;
              } else {
                sideCount = 1;
                highWeight = 1;
              }
            }
            if (probeLeft === 0) break;
          }
          met = high;
          there = highRead;
        }
      }
      return answer({ second: met, at: there.value.at });
    }
    const rest: number = gap - Math.max(0, covered);
    if (nearest === null || rest < least)
      [nearest, least] = [{ second, at }, rest];
    if (second >= interval.end) {
      const finding = (uncertified || props.keyed === true) && props.certify === true
        ? undecidedMeeting(props, nearest.second, least)
        : missedMeeting(props, nearest.second, least, recedes);
      return answer(nearest, [finding]);
    }
    let tailBound: number | null | undefined;
    let windowBound: number | null | undefined;
    if (!props.standing && props.enclose !== undefined) {
      if (interval.end > second) {
        tailBound = boundOf(second, interval.end);
        if (excluded(tailBound, interval.end)) {
          before = { second, left };
          second = interval.end;
          continue;
        }
      }
      while (cutCursor < cuts.length && cuts[cutCursor]! <= second) ++cutCursor;
      const windowEnd: number = cutCursor < cuts.length ? cuts[cutCursor]! : interval.end;
      if (windowEnd > second && windowEnd < interval.end) {
        windowBound = boundOf(second, windowEnd);
        if (excluded(windowBound, windowEnd)) {
          before = { second, left };
          second = windowEnd;
          continue;
        }
      }
    }
    if (second + step <= second)
      return answer(nearest, [
        stagedFinding("AutoMovieKinematicsMeetingTime.find", {
          kind: "range",
          value: step,
          expected: "A step that advances the reading in seconds",
          reason: `Adding the step at ${second} s gives the same reading again.`,
          fix: "Increase the time step or move the time origin closer to the meeting.",
        }),
      ]);
    while (cutCursor < cuts.length && cuts[cutCursor]! <= second) ++cutCursor;
    const nextCut: number = cutCursor < cuts.length ? cuts[cutCursor]! : interval.end;
    if (previousRate !== recedes || nextReady <= second) {
      previousRate = recedes;
      nextReady = Infinity;
      for (const goer of goers)
        for (const jump of readyMeeting(goer, recedes))
          if (jump > second && jump < nextReady) nextReady = jump;
    }
    const nextSecond: number = Math.min(
      interval.end,
      nextCut,
      props.standing ? interval.end : second + step,
      nextReady,
    );
    // The entire window was already tried above. Reaching this line means it was not excluded.
    let found: AutoMovieKinematicsMeetingTime.IMeeting | undefined;
    let stepBound: number | null | undefined;
    if (!props.standing && nextSecond > second && (nextSecond === nextCut || !excluded(stepBound = boundOf(second, nextSecond), nextSecond))) {
      // Without an enclosure nothing speaks of the seconds between two readings.
      if (props.enclose === undefined) uncertified = true;
      else {
        // The window's bound was asked once above. Only a certifiable window asks
        // bounds of its halves; an uncertified window halves on readings alone.
        const windowBoundValue: number | null | undefined = nextSecond === nextCut
          ? (nextCut < interval.end ? windowBound : tailBound)
          : stepBound;
        const pruneHalves: boolean = windowBoundValue !== null && windowBoundValue !== undefined;
        // Halve the span and take the earlier half first. A second in reach ends every
        // later half. A half stays open only as narrow as two times are one, or when
        // the readings for halving are used up.
        const limit: number = tolerance > 0
          ? tolerance / 4
          : 4 * Number.EPSILON * Math.max(Math.abs(second), Math.abs(nextSecond));
        const open: (readonly [number, number])[] = [[second, nextSecond]];
        while (open.length > 0) {
          const [from, to] = open.pop()!;
          // The whole span was tried before the halving began.
          if (pruneHalves && (from !== second || to !== nextSecond) && excluded(boundOf(from, to), to)) continue;
          const middle: number = from + (to - from) / 2;
          if (to - from <= limit || middle <= from || middle >= to || probes >= ISOLATION_READS) {
            uncertified = true;
            continue;
          }
          ++probes;
          const probed: ReturnType<typeof target> = readTarget(middle);
          if (!probed.success) {
            if (found !== undefined)
              return answer(found, [...probed.errors, unresolvedEarliest(from, found.second)]);
            return answer(nearest, probed.errors);
          }
          const distance: number = AutoMovieGeometryMath.hypot(
            probed.value.at.x - origin.x,
            probed.value.at.y - origin.y,
            probed.value.at.z - origin.z,
          );
          const coveredAt = joinCovers(goers, middle, probed.value.recedes);
          const reach: number = distance - coveredAt;
          const residual = distance - Math.max(0, coveredAt);
          if (residual < least || (residual === least && middle < nearest.second))
            [nearest, least] = [{ second: middle, at: probed.value.at }, residual];
          if (reach <= 0) {
            found = { second: middle, at: probed.value.at };
            pending = probed;
            open.length = 0;
            open.push([from, middle]);
          } else open.push([middle, to], [from, middle]);
        }
      }
    }
    before = { second, left };
    second = found?.second ?? nextSecond;
  }
}

/** Readings of the target that the halving of unexcluded spans may take in one search. */
const ISOLATION_READS: number = 64;
