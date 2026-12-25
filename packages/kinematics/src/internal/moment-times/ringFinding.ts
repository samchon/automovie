import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRing } from "./IMomentRing";
import { sayAddress } from "./sayAddress";
import { sayDuration } from "./sayDuration";
import { sayMoment } from "./sayMoment";
import { saySeconds } from "./saySeconds";

/**
 * One finding for bounds that contradict each other, with every member of the ring.
 *
 * @param plan What was decided when they did.
 * @param split Whether a need of moments at a share was divided over several times. Then
 *   another division might have held, so nothing is proved impossible.
 * @param left The member without which the seconds are found, `null` when none could be left out.
 */
export function ringFinding(
  { moments, durations }: AutoMovieKinematicsMomentTimes.IProps,
  { seconds, now }: IMomentPlan,
  { edges, least }: IMomentRing,
  split: boolean,
  left: IMomentEdge | null,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const sideOf = ({ duration, tail }: IMomentEdge): "least" | "most" =>
    durations[duration].from === tail ? "least" : "most";
  const sayEdge = (edge: IMomentEdge): string => {
    if (edge.duration === -1)
      return now === null
        ? `${sayMoment(moments, edge.head)} lies in the staging`
        : `${sayMoment(moments, edge.head)} comes no earlier than ${saySeconds(now)}, up to where everything has happened`;
    if (edge.duration >= 0)
      return sayDuration(moments, durations[edge.duration], sideOf(edge));
    const cause: IAutoMovieResolvedDuration = durations[-2 - edge.duration];
    return `moments at a share need time around them, because ${sayDuration(moments, cause, cause.least > -Infinity ? "least" : "most")}`;
  };
  const members: string[] = edges.flatMap((
    edge: IMomentEdge,
    index: number,
  ): string[] => {
    const next: IMomentEdge = edges[(index + 1) % edges.length];
    if (edge.head === next.tail) return [sayEdge(edge)];
    const stated: string[] = [edge.head, next.tail]
      .filter((moment: number): boolean => moment !== 0)
      .map((moment: number): string => moments[moment].second === null
        ? `${sayMoment(moments, moment)} has come at ${saySeconds(seconds[moment] ?? 0)}`
        : `${sayMoment(moments, moment)} is stated at ${saySeconds(seconds[moment] ?? 0)}`);
    return [sayEdge(edge), ...stated];
  });
  const free: IMomentEdge | undefined = edges.find((
    { duration }: IMomentEdge,
  ): boolean =>
    duration >= 0 && durations[duration].limit === null && durations[duration].statement !== null);
  let fix: string = `Give the staging or the stated seconds ${saySeconds(least)} more.`;
  if (free !== undefined) {
    const { statement, least: low, most: high }: IAutoMovieResolvedDuration = durations[free.duration];
    const change: string = sideOf(free) === "least"
      ? `Lower the least time from ${saySeconds(low)} to ${saySeconds(low - least)}`
      : `Raise the greatest time from ${saySeconds(high)} to ${saySeconds(high + least)}`;
    fix =
      `${change}${statement === null ? "" : ` in ${sayAddress(statement)}`}, or give way in another member.`;
  }
  return stagedFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: split ? "undecided" : "conflict",
    value: least,
    expected: "Bounds that one set of seconds can meet",
    reason: `Together these ask for ${saySeconds(least)} more than there are: ${members.join("; ")}. ${left === null
      ? "What is stated is played before the begin." : `It is played as near as can be to this one, which is not met: ${sayEdge(left)}.`}`,
    fix,
  });
}
