import type { IAutoMovieMotionInterval, IAutoMovieResolvedBody, IAutoMovieStagedLoose } from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { findBreak } from "./findBreak";

/**
 * Give a body the stored states of its loose parts, by part and time.
 *
 * Each part that is made of points needs states over the whole time in which the body
 * exists, because no place of a point follows from the coordinates. Loose joints have no
 * states of their own.
 */
export function writeLoose(
  { id, rig }: IAutoMovieResolvedBody,
  number: number,
  exists: readonly IAutoMovieMotionInterval[],
  loose: readonly AutoMovieKinematicsMotionWriting.ILoose[],
  report: ReportFinding,
): readonly IAutoMovieStagedLoose[] {
  const blocks: readonly IAutoMovieStagedLoose[] = loose
    .flatMap(({ body, parts }) => (body === number ? parts : []))
    .sort((a, b) => a.part - b.part || a.interval.start - b.interval.start);
  for (const [part, matter] of (rig.rig.loose ?? []).entries()) {
    if (matter.type === "joints") continue;
    const own: readonly IAutoMovieStagedLoose[] = blocks.filter((block) => block.part === part);
    const gap: number = findBreak(own.map(({ interval }) => interval), exists);
    if (gap < 0) continue;
    const reached: number | null = own[gap - 1]?.interval.end ?? exists[0]?.start ?? null;
    const next: IAutoMovieMotionInterval | undefined = own[gap]?.interval;
    const lacks: boolean = reached !== null && (next === undefined || next.start > reached);
    report({
      kind: lacks ? "missing" : "conflict", segments: ["bodies", number, "loose", part], value: lacks ? reached : next!.start,
      expected: `Stored states of ${matter.id} that follow each other over the time in which ${id} exists`,
      reason: lacks ? `Nothing tells where the points of ${matter.id} are from ${reached} s on.` : `States of ${matter.id} from ${next!.start} to ${next!.end} s lie outside that time or over others.`,
      fix: "Give each second of the body one block of states.",
    });
  }
  return blocks;
}
