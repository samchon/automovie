import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  AutoMovieStagingReportPart,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagingSample,
} from "@automovie/interface";

import { auditContactSamples } from "../leg-solving/auditContactSamples";
import { auditMotionSamples } from "../leg-solving/auditMotionSamples";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { compareSides } from "../staged-motion/compareSides";
import { unrollCurve } from "../staged-motion/unrollCurve";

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
  for (const [request, part] of asked.entries()) {
    if (typeof part === "string") continue;
    const { seconds } = part;
    const start = seconds[0] ?? motion.interval.start;
    const end = seconds.at(-1) ?? start;
    const missing = (reason: string): void => {
      rows.push({ request, start: Number.isFinite(start) ? start : motion.interval.start,
        end: Number.isFinite(end) ? end : motion.interval.end, reason });
    };
    if (seconds.length < 2 || !(start >= motion.interval.start && end <= motion.interval.end && end > start)) {
      missing("Give at least two increasing times within the finished motion.");
      continue;
    }
    const breaks: number[] = [];
    if (part.type === "contact-sampling") {
      const statement = staging.statements[part.statement];
      if (statement?.statement.type !== "relation" || !Number.isFinite(part.maxDistance) || part.maxDistance < 0) {
        missing("Contact sampling needs a relation and a nonnegative finite slip distance.");
        continue;
      }
      for (const body of statement.bodies) collect(breaks, body);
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
    if (!body.exists.some((span) => span.start <= start && span.end >= end) ||
        motion.unread?.some((gap) => gap.body === index && gap.coordinates.includes(axis) &&
          gap.interval.start < end && gap.interval.end > start)) {
      missing("The requested coordinate is unavailable for part of this interval.");
      continue;
    }
    collect(breaks, index);
    const curve = motion.curves[body.coordinates[axis]!];
    if (curve) addCuts(curve, start, end, breaks);
    const value = new Float64Array(1);
    const samples = auditMotionSamples({
      seconds, breaks, sampleRate, ...(drift && { drift }), ...(jerk && { jerk }),
      evaluate: (second, side) => {
        if (!curve) return body.still[axis]!;
        Cubic.readStagedCurve(curve, second, side, value);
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

function addCuts(curve: IAutoMovieStagedCurve, start: number, end: number, breaks: number[]): void {
  const { times, coefficients } = unrollCurve(curve, { start, end });
  for (let i = 1; i + 1 < times.length; ++i) {
    const second = times[i]!;
    if (second <= start || second >= end) continue;
    const seam = compareSides(1,
      { coefficients, first: 4 * (i - 1), seconds: second - times[i - 1]! },
      { coefficients, first: 4 * i, seconds: times[i + 1]! - second });
    if (seam.value > seam.valueSpan || seam.rate > seam.rateSpan) breaks.push(second);
  }
}
