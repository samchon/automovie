import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieRigLink,
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsStagedSampling,
} from "@automovie/kinematics";

import type { IFilmResult } from "../binding/IFilmResult";
import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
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
): IFilmResult<
  readonly IAutoMovieCompilerFilm.IAttentionSpan[],
  readonly IAutoMovieCompilerFilm.IAttentionSpan[] | null
> {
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
  let held: Map<string, IAutoMovieMotionInterval[]> | undefined;
  for (const [i, hold] of holds.entries()) {
    const { start: from, end: to } = hold;
    if (from >= to)
      return refuse("film.attention", "clock", ["holds", i], { ...hold }, "A finite intentional hold",
        "This hold has no positive duration.", "Supply increasing film seconds for the hold.");
    if (to <= start || from >= end || !subjects.length) continue;
    const { subject } = hold;
    held ??= new Map();
    const group = held.get(subject);
    const span = { start: from, end: to };
    if (group) group.push(span);
    else held.set(subject, [span]);
  }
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
  const requestedIndices: number[] = [];
  let links: Map<IAutoMovieStagedBody["rig"], ReadonlyMap<string, IAutoMovieRigLink>> | undefined;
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
    const subjectHolds = held?.get(subject) ?? [];
    if (subjectHolds.some((hold, i) => i > 0 && hold.start < subjectHolds[i - 1]!.start))
      subjectHolds.sort((a, b) => a.start - b.start);
    // Merge in the private list so a long hold cannot hide earlier ends
    // from the cursor as successive appearances pass them.
    let used: number = 0;
    for (const hold of subjectHolds) {
      const prior = subjectHolds[used - 1];
      if (!prior || hold.start > prior.end) subjectHolds[used++] = hold;
      else if (hold.end > prior.end)
        subjectHolds[used - 1] = { start: prior.start, end: hold.end };
    }
    subjectHolds.length = used;
    const freeTasks: IAttentionFreeTask[] = [];
    let linksById: ReadonlyMap<string, IAutoMovieRigLink> | undefined;
    let first: number = 0;
    let lastStart: number = -Infinity;
    let ends: Set<number> | undefined;
    for (const part of present) {
      if (part.start < lastStart) first = 0;
      lastStart = part.start;
      while (first < subjectHolds.length && subjectHolds[first]!.end <= part.start) ++first;
      for (const free of outside(part, subjectHolds, first)) {
        if (free.end - free.start < shortest) continue;
        if (
          AutoMovieKinematicsStagedSampling.isBodyStillOn(
            motion,
            body,
            free.start,
            free.end,
          )
        ) {
          freeTasks.push({ free, staticStill: true, speeds: null });
          continue;
        }
        // Only an unheld moving span needs a player and a mass lookup.
        if (!linksById) {
          requestedIndices.push(number);
          links ??= new Map();
          linksById = links.get(body.rig);
          if (!linksById) {
            const indexed = new Map<string, IAutoMovieRigLink>();
            for (const declared of body.rig.rig.links)
              indexed.set(declared.id, declared);
            links.set(body.rig, indexed);
            linksById = indexed;
          }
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
          const last: boolean = present.length === 1
            ? part.end === second
            : (ends ??= new Set(present.map((span) => span.end))).has(second);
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
    player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"],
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
            AutoMovieKinematicsStagedSampling.bodySpeed(
              task.body.rig,
              state,
              task.linksById,
            ) ?? fastestLink(state.velocities!, task.size);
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
  if (requestedIndices.length) {
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({
      motion,
      ...(requestedIndices.length < motion.bodies.length
        ? { bodies: Int32Array.from(requestedIndices) }
        : {}),
    });
    if (!prepared.success) return refuse("film.attention", "service", ["motion"], motion.staging,
      prepared.errors[0]!.expected, prepared.errors[0]!.reason, prepared.errors[0]!.fix);
    runQueryBatch(prepared.value, rightQueries, false);
    runQueryBatch(prepared.value, leftQueries, true);
  }

  // Phase 3: extract still spans and findings in exact subject order.
  let answered: number = 0;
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
    const subjectSpans: IAutoMovieCompilerFilm.IAttentionSpan[] = [];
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
        const whole: IAutoMovieStagedBound | undefined = volumeOf(
          task.number,
          span.start + (span.end - span.start) / 2,
          (reason): void => {
            task.failed = reason;
          },
        );
        if (!whole) continue;
        subjectSpans.push({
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
    else {
      ++answered;
      spans.push(...subjectSpans);
    }
  }
  return errors.length
    ? { success: false, value: answered > 0 ? spans : null, errors }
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
  readonly linksById: ReadonlyMap<string, IAutoMovieRigLink> | undefined;
  readonly size: number;
  failed: string | null;
  readonly freeTasks: IAttentionFreeTask[];
}

interface ISampleTarget {
  readonly taskIndex: number;
  readonly speeds: Float64Array;
  readonly sampleIndex: number;
}

/** The parts of an interval that no hold covers. */
function outside(
  interval: IAutoMovieMotionInterval,
  holds: readonly IAutoMovieMotionInterval[],
  first: number,
): readonly IAutoMovieMotionInterval[] {
  if (first === holds.length) return [interval];
  const free: IAutoMovieMotionInterval[] = [];
  let cursor: number = interval.start;
  for (let i = first; i < holds.length; ++i) {
    const hold = holds[i]!;
    if (hold.start >= interval.end) break;
    if (hold.start > cursor) free.push({ start: cursor, end: hold.start });
    cursor = Math.max(cursor, hold.end);
    if (cursor >= interval.end) return free;
  }
  if (cursor < interval.end) free.push({ start: cursor, end: interval.end });
  return free;
}
