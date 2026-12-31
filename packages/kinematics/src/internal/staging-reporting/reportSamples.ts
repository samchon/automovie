import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingReportPart,
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagingSample,
} from "@automovie/interface";

import { auditContactSamples } from "../leg-solving/auditContactSamples";
import { auditMotionSamples } from "../leg-solving/auditMotionSamples";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { readSeams } from "../staged-motion/readSeams";
import { framePlacers } from "../staging-reading/framePlacers";

/** Read only requested quantities from the finished motion, keeping both sides of every cut. */
export function reportSamples(
  context: IMeasureContext,
  asked: readonly AutoMovieStagingReportPart[],
): readonly IAutoMovieStagingSample[] {
  const { motion, staging } = context;
  const rows: IAutoMovieStagingSample[] = [];
  const bodies = new Map(motion.bodies.map(({ id }, i) => [id, i]));
  const changes = new Map<number, number[]>();
  for (const event of motion.events)
    if (event.kind === "impact" || event.kind === "change" || event.relation >= 0)
      for (const body of event.bodies) {
        let times = changes.get(body);
        if (!times) changes.set(body, (times = []));
        times.push(event.second);
      }
  const collect = (breaks: number[], index: number): void => {
    const body = motion.bodies[index];
    if (!body) return;
    for (const second of changes.get(index) ?? []) breaks.push(second);
    for (const { interval } of body.placements) breaks.push(interval.start, interval.end);
    for (const { interval } of body.parted ?? []) breaks.push(interval.start, interval.end);
    for (const { second } of body.opened ?? []) breaks.push(second);
    for (const { second } of body.ties ?? []) breaks.push(second);
  };
  // The same declaration may be requested at several indices. Its readings
  // belong to this motion only, and each occurrence owns its own findings.
  const firstRow = asked.length > 1 ? new Map<AutoMovieStagingReportPart, { index: number; request: number }>() : undefined;
  for (const [request, part] of asked.entries()) {
    if (typeof part === "string") continue;
    const earlier = firstRow?.get(part);
    if (earlier !== undefined) {
      const { index, request: original } = earlier;
      for (let i = index; rows[i]?.request === original; ++i)
        rows.push({ ...rows[i]!, request });
      continue;
    }
    firstRow?.set(part, { index: rows.length, request });
    const { seconds } = part;
    const start = seconds[0] ?? motion.interval.start;
    const end = seconds.at(-1) ?? start;
    const missing = (reason: string): void => {
      rows.push({
        request,
        start: start > -Infinity && start < Infinity ? start : motion.interval.start,
        end: end > -Infinity && end < Infinity ? end : motion.interval.end,
        reason,
      });
    };
    if (seconds.length < 2 || start < motion.interval.start || end > motion.interval.end || end <= start) {
      missing("Give at least two increasing times within the finished motion.");
      continue;
    }
    const breaks: number[] = [];
    if (part.type === "contact-sampling") {
      const statement = staging.statements[part.statement];
      if (
        statement?.statement.type !== "relation" ||
        part.maxDistance < 0 || part.maxDistance === Infinity
      ) {
        missing("Contact sampling needs a relation and a nonnegative finite slip distance.");
        continue;
      }
      const contactBodies: Set<number> = new Set(statement.bodies);
      for (const frame of statement.frames) {
        const placed = framePlacers(frame);
        for (const body of placed.bodies) contactBodies.add(body);
        for (const body of placed.bases) contactBodies.add(body);
      }
      const queue: number[] = [...contactBodies];
      for (let head: number = 0; head < queue.length; ++head) {
        const body = motion.bodies[queue[head]!];
        if (!body) continue;
        for (const placement of body.placements) {
          if (
            placement.type === "held" &&
            placement.interval.start < end &&
            placement.interval.end > start &&
            !contactBodies.has(placement.body)
          ) {
            contactBodies.add(placement.body);
            queue.push(placement.body);
          }
        }
      }
      for (const body of contactBodies) collect(breaks, body);
      for (const row of auditContactSamples({ context, statement: part.statement, seconds, breaks }))
        rows.push({ request, ...row });
      continue;
    }
    const { coordinate, drift, jerk, sampleRate } = part;
    const index = bodies.get(coordinate.body);
    const body = index === undefined ? undefined : motion.bodies[index];
    const axis = body && findAxis(body, coordinate.of, coordinate.axis);
    if (index === undefined || !body || axis === undefined || axis < 0 || (!drift && !jerk)) {
      missing("Choose one rig coordinate and request drift or jerk.");
      continue;
    }
    const unavailableReason = "The requested coordinate is unavailable for part of this interval.";
    const unavailable = unavailableCoordinateGaps(body.exists, motion.unread, index, axis, start, end);
    if (unavailable.length === 1 && unavailable[0]!.start <= start && unavailable[0]!.end >= end) {
      missing(unavailableReason);
      continue;
    }
    collect(breaks, index);
    const curve = motion.curves[body.coordinates[axis]!];
    if (curve)
      readSeams(curve).walk({ start, end }, coordinate.of, ({ second }) => breaks.push(second));
    const value = new Float64Array(1);
    const samples = auditMotionSamples({
      seconds,
      breaks,
      ...(unavailable.length > 0 && {
        unavailable: unavailable.map((gap) => ({ ...gap, reason: unavailableReason })),
      }),
      sampleRate,
      ...(drift && { drift }),
      ...(jerk && { jerk }),
      evaluate: (second, side) => {
        if (!curve) return body.still[axis]!;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value);
        return value[0]!;
      },
    });
    for (const { jerk: band, ...sample } of samples) {
      if (!band) rows.push({ request, ...sample });
      else {
        const { correctedBandRms, uncorrectedBandRms, correctedPeakAmplitude,
          uncorrectedPeakAmplitude, peakHz, totalRms, binCount, undecided } = band;
        rows.push({ request, ...sample, jerk: {
          correctedBandRms, uncorrectedBandRms, correctedPeakAmplitude,
          uncorrectedPeakAmplitude, peakHz, totalRms, binCount, undecided,
        } });
      }
    }
  }
  return rows;
}

function findAxis(body: IAutoMovieStagedBody, of: string, axis?: string): number {
  let found = -1;
  for (const [index, one] of body.rig.coordinates.entries())
    if (one.of === of && (axis === undefined || one.axis === axis)) {
      if (found >= 0) return -1;
      found = index;
    }
  return found;
}

/** Merged intervals inside [start, end] where the coordinate does not exist or was left unread. */
function unavailableCoordinateGaps(
  exists: readonly IAutoMovieMotionInterval[],
  unread: readonly IAutoMovieStagedMotion.IUnread[] | undefined,
  bodyIndex: number,
  axis: number,
  start: number,
  end: number,
): readonly IAutoMovieMotionInterval[] {
  const present: { start: number; end: number }[] = [];
  for (const span of exists) {
    const s = Math.max(start, span.start);
    const e = Math.min(end, span.end);
    if (e > s) present.push({ start: s, end: e });
  }
  present.sort((a, b) => a.start - b.start || a.end - b.end);
  const mergedPresent: { start: number; end: number }[] = [];
  for (const span of present) {
    const last = mergedPresent.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else mergedPresent.push({ ...span });
  }
  const gaps: { start: number; end: number }[] = [];
  let cursor = start;
  for (const span of mergedPresent) {
    if (span.start > cursor) gaps.push({ start: cursor, end: span.start });
    cursor = span.end;
  }
  if (cursor < end) gaps.push({ start: cursor, end });
  if (unread) {
    for (const gap of unread) {
      if (gap.body !== bodyIndex || !gap.coordinates.includes(axis)) continue;
      const s = Math.max(start, gap.interval.start);
      const e = Math.min(end, gap.interval.end);
      if (e > s) gaps.push({ start: s, end: e });
    }
  }
  if (gaps.length <= 1) return gaps;
  gaps.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: { start: number; end: number }[] = [{ ...gaps[0]! }];
  for (let i = 1; i < gaps.length; ++i) {
    const current = gaps[i]!;
    const last = merged[merged.length - 1]!;
    if (current.start <= last.end) last.end = Math.max(last.end, current.end);
    else merged.push({ ...current });
  }
  return merged;
}
