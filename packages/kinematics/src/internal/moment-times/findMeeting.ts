import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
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
 * somebody leaves or could first arrive, since what is covered may jump there. Between the last
 * reading with a gap and the first without one, what is left is taken to fall evenly, and the
 * second at which that line reaches nothing is the answer.
 *
 * Where there is no meeting, the reading with the least distance left stands beside the finding.
 */
export function findMeeting(
  props: AutoMovieKinematicsMeetingTime.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting | null> {
  const { target, goers, interval, step, tolerance }: AutoMovieKinematicsMeetingTime.IProps = props;
  const errors: ReturnType<typeof stagedFinding>[] = goers.flatMap(
    (goer, index: number): ReturnType<typeof stagedFinding>[] =>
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
  const excludes = (from: number, to: number): boolean => {
    if (props.enclose === undefined) return false;
    const bound = props.enclose(from, to);
    if (bound === null) return false;
    const endSlack = to === interval.end && tolerance > 0 ? tolerance / 4 : 0;
    return bound > maxMeetingCover(goers, to, endSlack);
  };
  for (;;) {
    const read: ReturnType<typeof target> = standing ?? target(second);
    if (props.standing && second > interval.start) standing = read;
    if (!read.success)
      return { success: false, value: null, errors: [...errors, ...read.errors] };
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
      let there: IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.ITarget> = props.standing || met === second
        ? read
        : target(met);
      if (!there.success)
        return { success: false, value: null, errors: [...errors, ...there.errors] };
      // Certify an interpolated moving-target crossing: if the gap is still positive at `met`,
      // refine strictly inside the certified bracket [met, second] until the returned time meets the target.
      if (!props.standing && met < second) {
        const leftAt = (
          at: number,
          sample: AutoMovieKinematicsMeetingTime.ITarget,
        ): number =>
          AutoMovieGeometryMath.hypot(
            sample.at.x - origin.x,
            sample.at.y - origin.y,
            sample.at.z - origin.z,
          ) - joinCovers(goers, at, sample.recedes);
        let lowLeft: number = leftAt(met, there.value);
        if (lowLeft > 0) {
          let low: number = met;
          let high: number = second;
          let highLeft: number = left;
          let highRead = read;
          const limit: number = tolerance > 0
            ? tolerance / 4
            : 1e-12 * Math.max(1, Math.abs(second));
          // Illinois regula falsi halves the stale side's weight when consecutive probes land
          // on the same side, collapsing both endpoints superlinearly into `high - low <= limit`.
          let lowWeight: number = 1;
          let highWeight: number = 1;
          let sideCount: number = 0;
          while (high - low > limit) {
            const weightedLow: number = lowWeight * lowLeft;
            const weightedHigh: number = highWeight * highLeft;
            const denom: number = weightedLow - weightedHigh;
            let probe: number = denom > 0 && Math.abs(sideCount) < 4
              ? low + (high - low) * (weightedLow / denom)
              : low + (high - low) / 2;
            if (!(low < probe && probe < high)) probe = low + (high - low) / 2;
            if (!(low < probe && probe < high)) break;
            const probed = target(probe);
            if (!probed.success)
              return { success: false, value: null, errors: [...errors, ...probed.errors] };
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
      const value: AutoMovieKinematicsMeetingTime.IMeeting = {
        second: met,
        at: there.value.at,
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
    const rest: number = gap - Math.max(0, covered);
    if (nearest === null || rest < least)
      [nearest, least] = [{ second, at }, rest];
    if (second >= interval.end) {
      const finding = uncertified && props.certify === true
        ? undecidedMeeting(props, nearest.second, least)
        : missedMeeting(props, nearest.second, least, recedes);
      return { success: false, value: nearest, errors: [...errors, finding] };
    }
    if (!props.standing && props.enclose !== undefined) {
      if (interval.end > second && excludes(second, interval.end)) {
        before = { second, left };
        second = interval.end;
        continue;
      }
      while (cutCursor < cuts.length && cuts[cutCursor]! <= second) ++cutCursor;
      const windowEnd: number = cutCursor < cuts.length ? cuts[cutCursor]! : interval.end;
      if (windowEnd > second && windowEnd < interval.end && excludes(second, windowEnd)) {
        before = { second, left };
        second = windowEnd;
        continue;
      }
    }
    if (second + step <= second)
      return {
        success: false,
        value: nearest,
        errors: [...errors, stagedFinding("AutoMovieKinematicsMeetingTime.find", {
          kind: "range",
          value: step,
          expected: "A step that advances the reading in seconds",
          reason: `Adding the step at ${second} s gives the same reading again.`,
          fix: "Increase the time step or move the time origin closer to the meeting.",
        })],
      };
    while (cutCursor < cuts.length && cuts[cutCursor]! <= second) ++cutCursor;
    const nextCut: number = cutCursor < cuts.length ? cuts[cutCursor]! : interval.end;
    const nextSecond: number = Math.min(
      interval.end,
      nextCut,
      props.standing ? interval.end : second + step,
      ...goers.flatMap((goer): readonly number[] => readyMeeting(goer, recedes)).map((
        jump: number,
      ): number => jump > second ? jump : Infinity),
    );
    if (!props.standing && nextSecond > second && !excludes(second, nextSecond))
      uncertified = true;
    before = { second, left };
    second = nextSecond;
  }
}
