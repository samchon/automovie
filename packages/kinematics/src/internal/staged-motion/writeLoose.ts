import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { findBreak } from "./findBreak";
import { mendLoose } from "./mendLoose";
import { pointsAt } from "./pointsAt";

/**
 * Give a body the stored states of its loose parts, by part and time.
 *
 * Each part that is made of points needs states over the whole time in which the body
 * exists, because no place of a point follows from the coordinates. Where they lack or
 * state one time twice, that is told and they are mended. Loose joints have no states of
 * their own.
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
  const matters: IAutoMovieResolvedRig["rig"]["loose"] = rig.rig.loose ?? [];
  for (const part of new Set(blocks.map((block) => block.part)))
    if (!pointsAt(part, matters.length) || matters[part]!.type === "joints")
      report({
        kind: "reference", segments: ["bodies", number, "loose"], value: part, expected: `The number of a part of ${id} that is made of points`,
        reason: `${id} has no such part with the number ${part}, so its states are left out.`, fix: "Name a loose part of the rig that is a cord, a sheet or a volume.",
      });
  return matters.flatMap((matter, part) => {
    if (matter.type === "joints") return [];
    const own: readonly IAutoMovieStagedLoose[] = blocks.filter(
      (block) => block.part === part,
    );
    const gap: number = findBreak(
      own.map(({ interval }) => interval),
      exists,
    );
    if (gap < 0) return own;
    const reached: number | null = own[gap - 1]?.interval.end ?? exists[0]?.start ?? null;
    const next: IAutoMovieMotionInterval | undefined = own[gap]?.interval;
    const lacks: boolean = reached !== null && (next === undefined || next.start > reached);
    report({
      kind: lacks ? "missing" : "conflict",
      segments: ["bodies", number, "loose", part],
      value: lacks ? reached : next!.start,
      expected: `Stored states of ${matter.id} that follow each other over the time in which ${id} exists`,
      reason: lacks
        ? `Nothing tells where the points of ${matter.id} are from ${reached} s on, so they stay where they were last.`
        : `States of ${matter.id} from ${next!.start} to ${next!.end} s lie outside that time or over others, and are left out there.`,
      fix: "Give each second of the body one block of states.",
    });
    return mendLoose(part, matter.rest, own, exists);
  });
}
