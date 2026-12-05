import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSimulation,
} from "@automovie/interface";

import type { IHumanAuditOwnedSegment } from "./IHumanAuditOwnedSegment";
import type { IHumanAuditOwnedWindow } from "./IHumanAuditOwnedWindow";
import type { IHumanAuditSolverContact } from "./IHumanAuditSolverContact";
import { prepareSplitSolvedHumanAuditSpan } from "./prepareSplitSolvedHumanAuditSpan";
import { readHumanAuditOwnedWindow } from "./readHumanAuditOwnedWindow";

/** Replace authored bearing windows with solver contacts where ownership changed. */
export function solvedHumanAuditSpans(
  spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[],
  subject: string,
  body: IAutoMovieMotionHumanBody,
  simulations: readonly IAutoMovieMotionHumanSimulation[],
): IAutoMovieMotionHumanAuditMotion.ISpan[] {
  let read: IAutoMovieMotionHumanAuditMotion.ISpan[] = [...spans];
  for (const record of simulations) {
    const owned: IHumanAuditOwnedWindow | null =
      readHumanAuditOwnedWindow(record, subject);
    if (owned === null) continue;
    const split: (
      span: IAutoMovieMotionHumanAuditMotion.ISpan,
    ) => IAutoMovieMotionHumanAuditMotion.ISpan[] =
      prepareSplitSolvedHumanAuditSpan(
        owned,
        contacts(record, subject, owned.segments),
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          owns(owned.segments, window, body),
      );
    read = read.flatMap(split);
  }
  return read;
}

/** Only solver contacts against floor or props bear the body here. */
function contacts(
  record: IAutoMovieMotionHumanSimulation,
  subject: string,
  segments: readonly IHumanAuditOwnedSegment[],
): IHumanAuditSolverContact[] {
  const out: IHumanAuditSolverContact[] = [];
  for (const receipt of record.simulation.cache.contacts)
    for (const [own, other] of [
      [receipt.a, receipt.b],
      [receipt.b, receipt.a],
    ] as const) {
      if (own.body !== subject) continue;
      const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
        segments.find(
          (segment: IHumanAuditOwnedSegment): boolean =>
            segment.bone === own.bone,
        )?.part;
      const support: IAutoMovieMotionHumanContactWindow.ISupport | null =
        other.body === "floor"
          ? { kind: "ground" }
          : other.body.startsWith(PROP)
            ? { kind: "prop", subject: other.body.slice(PROP.length) }
            : null;
      if (part === undefined || support === null) continue;
      out.push({
        part,
        support,
        start: record.window.start + receipt.start,
        end: record.window.start + receipt.end,
      });
    }
  return out;
}

/** A named region identifies its bone before a general contact part can match. */
function owns(
  segments: readonly IHumanAuditOwnedSegment[],
  window: IAutoMovieMotionHumanContactWindow,
  body: IAutoMovieMotionHumanBody,
): boolean {
  const bone: string | undefined =
    window.region === undefined
      ? undefined
      : body.surfaces.regions[window.region].bone;
  return segments.some(
    (segment: IHumanAuditOwnedSegment): boolean =>
      segment.taken &&
      (bone === undefined
        ? segment.part === window.part
        : segment.bone === bone),
  );
}

const PROP: string = "prop:";
