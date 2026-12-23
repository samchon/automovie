import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { timesFinding } from "../path-timing/timesFinding";
import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRing } from "./IMomentRing";
import { sayAddress } from "./sayAddress";
import { sayDuration } from "./sayDuration";
import { sayMoment } from "./sayMoment";
import { saySeconds } from "./saySeconds";

/** One finding for bounds that contradict each other, with every member of the ring. */
export function ringFinding(
  { moments, durations }: AutoMovieKinematicsMomentTimes.IProps,
  { edges, least }: IMomentRing,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const sideOf = ({ duration, tail }: IMomentEdge): "least" | "most" =>
    durations[duration].from === tail ? "least" : "most";
  const members: string[] = edges.flatMap((edge: IMomentEdge, index: number): string[] => {
    const next: IMomentEdge = edges[(index + 1) % edges.length];
    const asked: string = edge.duration < 0
      ? `${sayMoment(moments, edge.head)} lies in the staging`
      : sayDuration(moments, durations[edge.duration], sideOf(edge));
    if (edge.head === next.tail) return [asked];
    const stated: string[] = [edge.head, next.tail]
      .filter((moment: number): boolean => moment !== 0)
      .map((moment: number): string =>
        `${sayMoment(moments, moment)} is stated at ${saySeconds(moments[moment].second ?? 0)}`);
    return [asked, ...stated];
  });
  const free: IMomentEdge | undefined = edges.find(({ duration }: IMomentEdge): boolean =>
    duration >= 0 && durations[duration].limit === null && durations[duration].statement !== null);
  let fix: string = `Give the staging or the stated seconds ${saySeconds(least)} more.`;
  if (free !== undefined) {
    const { statement, least: low, most: high }: IAutoMovieResolvedDuration = durations[free.duration];
    const change: string = sideOf(free) === "least"
      ? `Lower the least time from ${saySeconds(low)} to ${saySeconds(low - least)}`
      : `Raise the greatest time from ${saySeconds(high)} to ${saySeconds(high + least)}`;
    fix = `${change}${statement === null ? "" : ` in ${sayAddress(statement)}`}, or give way in another member.`;
  }
  return timesFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: "conflict",
    value: least,
    expected: "Bounds that one set of seconds can meet",
    reason: `Together these ask for ${saySeconds(least)} more than there are: ${members.join("; ")}.`,
    fix,
  });
}
