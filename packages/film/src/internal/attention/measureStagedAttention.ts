import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieRigLink,
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import type { IFilmResult } from "../binding/IFilmResult";
import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import { bodySpeed } from "../staged/bodySpeed";
import { fastestLink } from "../staged/fastestLink";
import { looseSpeed } from "../staged/looseSpeed";
import { stillSpans } from "../staged/stillSpans";

/**
 * Sample cadence in seconds (`1 / 24 s`, reciprocal of the SMPTE/DCI 24 Hz
 * cinema frame rate), matched to the default `relativeSpeed = 24 / 1080`
 * (one pixel per 24 fps frame on a 1080-line picture height) across any
 * positive finite interval.
 */
const PERIOD: number = 1 / 24;

/**
 * Find the spans in which a body of a staging stays still outside its declared holds.
 *
 * A body is still while the root mean square speed of its mass, and that of the
 * points of each loose part, stay below a share of its own size per second. The
 * speeds are sampled at the frames of a film, because what moves only between two
 * frames is in no picture. Whether a still span looks wrong is left to the reviewer
 * of the picture.
 */
export function measureStagedAttention(
  input: IAutoMovieCompilerFilm.IAttention,
): IFilmResult<IAutoMovieCompilerFilm.IAttentionSpan[]> {
  const { motion, subjects, interval, holds = [], shortest = 1.5, relativeSpeed = 24 /
    1080 } = input;
  const { start, end } = interval;
  for (
    const [field, value] of
    [["shortest", shortest], ["relativeSpeed", relativeSpeed]] as const
  )
    if (value <= 0) return refuse("film.attention", "service", [field], value, "A number above zero",
      `The ${field} of this observation is not above zero.`, `Supply a positive ${field}, or leave it out.`);
  if (end - start < shortest)
    return refuse("film.attention", "clock", ["interval"], { start, end }, `At least ${shortest} seconds`,
      "The interval is shorter than the shortest still span, so nothing in it can be judged.",
      "Give a longer interval, or a shorter `shortest`.");
  if (start < motion.interval.start || end > motion.interval.end)
    return refuse("film.attention", "clock", ["interval"], { start, end },
      `An interval inside ${motion.interval.start} to ${motion.interval.end} s`,
      "The staging does not run over the whole interval.", "Select ordered film seconds within the staging.");
  for (const [i, hold] of holds.entries()) if (hold.start >= hold.end)
    return refuse("film.attention", "clock", ["holds", i], { ...hold }, "A finite intentional hold",
      "This hold has no positive duration.", "Supply increasing film seconds for the hold.");
  const prepared: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare(
    { motion },
  );
  if (!prepared.success) return refuse("film.attention", "service", ["motion"], motion.staging,
    prepared.errors[0]!.expected, prepared.errors[0]!.reason, prepared.errors[0]!.fix);
  const { value: player } = prepared;

  const bodyIndexById: Map<string, number> = new Map();
  for (let i: number = 0; i < motion.bodies.length; ++i)
    bodyIndexById.set(motion.bodies[i]!.id, i);

  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const spans: IAutoMovieCompilerFilm.IAttentionSpan[] = [];

  function pushSubjectFault(
    index: number,
    subject: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    errors.push({
      ...filmFinding("film.attention", "service", ["subjects", index], subject, expected, reason, fix),
      location: { subject, filmTime: start },
    });
  }

  function volumeOf(
    bodyNumber: number,
    second: number,
    onError: (reason: string) => void,
  ): IAutoMovieStagedBound | undefined {
    const found: ReturnType<typeof AutoMovieKinematicsMotionBounding.bound> = AutoMovieKinematicsMotionBounding.bound(
      {
        motion,
        interval: { start: second, end: second },
        bodies: Int32Array.of(bodyNumber),
        links: false,
      },
    );
    if (found.success)
      return found.value.find(({ link }): boolean => link === -1);
    onError(found.errors[0]!.reason);
    return undefined;
  }

  // Phase 1: validate unique subjects in declared order and collect shared sample timestamps.
  const entries: (
    | { readonly kind: "error"; readonly index: number; readonly subject: string; readonly expected: string; readonly reason: string; readonly fix: string }
    | { readonly kind: "task"; readonly taskIndex: number }
  )[] = [];
  const tasks: IAttentionSubjectTask[] = [];
  const rightQueries: Map<number, ISampleTarget[]> = new Map();
  const leftQueries: Map<number, ISampleTarget[]> = new Map();
  const seenSubjects: Set<string> = new Set();

  for (const [index, subject] of subjects.entries()) {
    if (seenSubjects.has(subject)) continue;
    seenSubjects.add(subject);
    const number: number | undefined = bodyIndexById.get(subject);
    const body: IAutoMovieStagedBody | undefined =
      number !== undefined ? motion.bodies[number] : undefined;
    const present: readonly IAutoMovieMotionInterval[] = (body?.exists ?? [])
      .map((part): IAutoMovieMotionInterval => ({
        start: Math.max(start, part.start),
        end: Math.min(end, part.end),
      }))
      .filter((part): boolean => part.start < part.end);
    if (!body || number === undefined || !present.length) {
      entries.push({
        kind: "error",
        index,
        subject,
        expected: "A body that exists in the interval",
        reason: body
          ? "This body does not exist at any second of the interval."
          : "The staging has no such body.",
        fix: "Name a body of the staging, and seconds in which it exists.",
      });
      continue;
    }
    let failed: string | null = null;
    const size: number = Math.max(
      0,
      ...present.flatMap((part): number[] =>
        [part.start, part.end].map((second): number => {
          const whole: IAutoMovieStagedBound | undefined = volumeOf(
            number,
            second,
            (reason): void => {
              failed = reason;
            },
          );
          return whole ? AutoMovieGeometryVector3.distance(whole.least, whole.most) : 0;
        }),
      ),
    );
    if (failed === null && (size === 0 || size === Infinity)) {
      entries.push({
        kind: "error",
        index,
        subject,
        expected: "A body with an extent",
        reason: size
          ? "This body has no end, so no speed is small beside its size."
          : "This body has one link without a solid, so it has no size.",
        fix: "Give its rig the solids that it has, or leave it out.",
      });
      continue;
    }

    const taskIndex: number = tasks.length;
    const subjectHolds: readonly IAutoMovieMotionInterval[] = holds.filter(
      (hold): boolean => hold.subject === subject,
    );
    const freeTasks: IAttentionFreeTask[] = [];
    for (const part of present) {
      for (const free of outside(part, subjectHolds)) {
        if (free.end - free.start < shortest) continue;
        if (isBodyStillOn(motion, body, free.start, free.end)) {
          freeTasks.push({ free, staticStill: true, speeds: null });
          continue;
        }
        const count: number = Math.max(
          1,
          Math.ceil((free.end - free.start) / PERIOD - PERIOD_STEP_EPSILON),
        );
        const speeds: Float64Array = new Float64Array(count + 1);
        for (let i: number = 0; i <= count; ++i) {
          const second: number =
            i === count
              ? free.end
              : free.start + ((free.end - free.start) * i) / count;
          const last: boolean = present.some(
            (intervalPart): boolean => intervalPart.end === second,
          );
          const bucketMap: Map<number, ISampleTarget[]> = last
            ? leftQueries
            : rightQueries;
          let bucket: ISampleTarget[] | undefined = bucketMap.get(second);
          if (bucket === undefined) {
            bucket = [];
            bucketMap.set(second, bucket);
          }
          bucket.push({ taskIndex, speeds, sampleIndex: i });
        }
        freeTasks.push({ free, staticStill: false, speeds });
      }
    }
    const linksById: Map<string, IAutoMovieRigLink> = new Map();
    for (const declared of body.rig.rig.links)
      linksById.set(declared.id, declared);
    tasks.push({
      index,
      subject,
      number,
      body,
      linksById,
      size,
      failed,
      freeTasks,
    });
    entries.push({ kind: "task", taskIndex });
  }

  // Phase 2: evaluate each unique (second, side) once for all active subjects.
  function runQueryBatch(
    queries: ReadonlyMap<number, readonly ISampleTarget[]>,
    left: boolean,
  ): void {
    for (const [second, targets] of queries) {
      const sample: IAutoMovieStagedSample = player.read({
        second,
        rates: true,
        ...(left ? { side: "left" } : {}),
      });
      for (let t: number = 0; t < targets.length; ++t) {
        const target: ISampleTarget = targets[t]!;
        const task: IAttentionSubjectTask = tasks[target.taskIndex]!;
        const state: IAutoMovieStagedSampleBody = sample.bodies[task.number]!;
        if (state.type !== "present") {
          target.speeds[target.sampleIndex] = Infinity;
        } else {
          let speed: number =
            bodySpeed(task.body.rig, state, task.linksById) ??
            fastestLink(state.velocities!, task.size);
          if (state.looseSpeeds !== undefined && state.looseSpeeds !== null) {
            for (let l: number = 0; l < state.looseSpeeds.length; ++l) {
              const ls: number = looseSpeed(state.looseSpeeds[l]!);
              if (ls > speed) speed = ls;
            }
          }
          target.speeds[target.sampleIndex] = speed;
        }
      }
    }
  }
  runQueryBatch(rightQueries, false);
  runQueryBatch(leftQueries, true);

  // Phase 3: extract still spans and findings in exact subject order.
  for (const entry of entries) {
    if (entry.kind === "error") {
      pushSubjectFault(
        entry.index,
        entry.subject,
        entry.expected,
        entry.reason,
        entry.fix,
      );
      continue;
    }
    const task: IAttentionSubjectTask = tasks[entry.taskIndex]!;
    let open: boolean = false;
    for (const freeTask of task.freeTasks) {
      const { free, staticStill, speeds } = freeTask;
      let still: readonly IAutoMovieMotionInterval[];
      if (staticStill) {
        still = [{ start: free.start, end: free.end }];
      } else {
        let cursor: number = 0;
        still = stillSpans(
          free,
          shortest,
          PERIOD,
          relativeSpeed * task.size,
          (): number => speeds![cursor++]!,
        );
      }
      open ||=
        still.length !== 1 ||
        still[0]!.start > free.start ||
        still[0]!.end < free.end;
      for (const span of still) {
        const whole: IAutoMovieStagedBound = volumeOf(
          task.number,
          span.start + (span.end - span.start) / 2,
          (reason): void => {
            task.failed = reason;
          },
        )!;
        spans.push({
          subject: task.subject,
          start: span.start,
          end: span.end,
          duration: span.end - span.start,
          limit: shortest,
          point: AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.add(whole.least, whole.most),
            0.5,
          ),
        });
      }
    }
    if (task.failed !== null)
      pushSubjectFault(
        task.index,
        task.subject,
        "A body whose place is known",
        task.failed,
        "Compile the staging again.",
      );
    else if (
      open &&
      task.body.rig.rig.links.some(({ mass }): boolean => mass === null)
    )
      pushSubjectFault(
        task.index,
        task.subject,
        "A body whose links state their masses",
        "Some part of this body moves, and without the masses nobody can tell whether the body as a whole does.",
        "State the mass of every link of its rig.",
      );
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: spans };
}

/**
 * Dimensionless step-count rounding guard (`1e-6` frames) preventing binary64
 * division residue from adding an extra sample when `(end - start) / PERIOD`
 * is an exact integer; every free span still takes at least one step.
 */
const PERIOD_STEP_EPSILON: number = 1e-6;

interface IAttentionFreeTask {
  readonly free: IAutoMovieMotionInterval;
  readonly staticStill: boolean;
  readonly speeds: Float64Array | null;
}

interface IAttentionSubjectTask {
  readonly index: number;
  readonly subject: string;
  readonly number: number;
  readonly body: IAutoMovieStagedBody;
  readonly linksById: ReadonlyMap<string, IAutoMovieRigLink>;
  readonly size: number;
  failed: string | null;
  readonly freeTasks: IAttentionFreeTask[];
}

interface ISampleTarget {
  readonly taskIndex: number;
  readonly speeds: Float64Array;
  readonly sampleIndex: number;
}

/**
 * Prove whether a compiled body has identically zero link and loose-part
 * velocity throughout `[start, end]` from its polynomial curve segments alone.
 */
function isBodyStillOn(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  start: number,
  end: number,
): boolean {
  if (body.placements.length === 0) return false;
  for (let i: number = 0; i < body.loose.length; ++i) {
    const loose = body.loose[i]!;
    if (loose.interval.end >= start && loose.interval.start <= end)
      return false;
  }
  if (body.parted !== undefined) {
    for (let i: number = 0; i < body.parted.length; ++i) {
      const interval: IAutoMovieMotionInterval = body.parted[i]!.interval;
      if (interval.end >= start && interval.start <= end) return false;
    }
  }
  if (body.opened !== undefined) {
    for (let i: number = 0; i < body.opened.length; ++i) {
      const s: number = body.opened[i]!.second;
      if (s >= start && s <= end) return false;
    }
  }
  for (let i: number = 0; i < body.placements.length; ++i) {
    const placement = body.placements[i]!;
    if (placement.interval.end < start || placement.interval.start > end)
      continue;
    if (placement.type !== "free") return false;
    const placeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.place];
    const attitudeCurve: IAutoMovieStagedCurve | undefined =
      motion.curves[placement.attitude];
    if (
      placeCurve === undefined ||
      attitudeCurve === undefined ||
      !isCurveStillOn(placeCurve, start, end) ||
      !isCurveStillOn(attitudeCurve, start, end)
    )
      return false;
  }
  for (let i: number = 0; i < body.coordinates.length; ++i) {
    const curveIndex: number = body.coordinates[i]!;
    if (curveIndex < 0) continue;
    const curve: IAutoMovieStagedCurve | undefined = motion.curves[curveIndex];
    if (curve === undefined || !isCurveStillOn(curve, start, end)) return false;
  }
  return true;
}

/** True when every cubic piece of `curve` touching `[start, end]` has zero derivative. */
function isCurveStillOn(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): boolean {
  const { times, coefficients, width, repeats } = curve;
  const pieces: number = times.length - 1;
  if (pieces <= 0) return true;
  let firstPiece: number = 0;
  let lastPiece: number = pieces - 1;
  if (repeats === undefined) {
    if (end < times[0]! || start > times[pieces]!) return true;
    firstPiece = findCurvePiece(times, start);
    if (firstPiece > 0 && times[firstPiece] === start) --firstPiece;
    lastPiece = findCurvePiece(times, end);
  }
  for (let piece: number = firstPiece; piece <= lastPiece; ++piece) {
    for (let c: number = 0; c < width; ++c) {
      const base: number = 4 * (width * piece + c);
      if (
        coefficients[base + 1] !== 0 ||
        coefficients[base + 2] !== 0 ||
        coefficients[base + 3] !== 0
      )
        return false;
    }
  }
  return true;
}

function findCurvePiece(times: Float64Array, second: number): number {
  const pieces: number = times.length - 1;
  if (second <= times[0]!) return 0;
  if (second >= times[pieces]!) return pieces - 1;
  let lo: number = 0;
  let hi: number = pieces;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (times[mid]! <= second) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The parts of an interval that no hold covers. */
function outside(
  interval: IAutoMovieMotionInterval,
  holds: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieMotionInterval[] {
  let left: readonly IAutoMovieMotionInterval[] = [interval];
  for (const hold of holds)
    left = left.flatMap((part): IAutoMovieMotionInterval[] => [
      { start: part.start, end: Math.min(part.end, hold.start) }, { start: Math.max(part.start, hold.end), end: part.end },
    ].filter((rest): boolean => rest.start < rest.end));
  return left;
}
