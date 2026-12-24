import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedLoose,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";

import type { IFilmResult } from "../binding/IFilmResult";
import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import type { IStillMeasure } from "../staged/IStillMeasure";
import { bodySpeed } from "../staged/bodySpeed";
import { bodySpeedBound } from "../staged/bodySpeedBound";
import { bodySpeedChange } from "../staged/bodySpeedChange";
import { looseMeasure } from "../staged/looseMeasure";
import { stillSpans } from "../staged/stillSpans";

/**
 * Find the spans in which a body of a staging stays still outside its declared holds.
 *
 * A body is still while the root mean square speed of its mass, and that of the
 * points of each loose part, stay below a share of its own size per second. The
 * bounds of the motion decide it, so no movement hides between two readings.
 * Whether a still span looks wrong is left to the reviewer of the picture.
 */
export function measureStagedAttention(
  input: IAutoMovieCompilerFilm.IStagedAttention,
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

  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const spans: IAutoMovieCompilerFilm.IAttentionSpan[] = [];
  for (const [index, subject] of subjects.entries()) {
    if (subjects.indexOf(subject) !== index) continue;
    function fault(expected: string, reason: string, fix: string): void {
      errors.push({
        ...filmFinding("film.attention", "service", ["subjects", index], subject, expected, reason, fix),
        location: { subject, filmTime: start },
      });
    }
    const number: number = motion.bodies.findIndex(
      ({ id }): boolean => id === subject,
    );
    const body: IAutoMovieStagedBody | undefined = motion.bodies[number];
    const present: readonly IAutoMovieMotionInterval[] = (body?.exists ?? []).map((
      part,
    ): IAutoMovieMotionInterval =>
      ({ start: Math.max(start, part.start), end: Math.min(end, part.end) })).filter((
        part,
      ): boolean => part.start < part.end);
    if (!body || !present.length) {
      fault(
        "A body that exists in the interval",
        body
          ? "This body does not exist at any second of the interval."
          : "The staging has no such body.",
        "Name a body of the staging, and seconds in which it exists.",
      );
      continue;
    }
    const { rig, loose } = body;
    let failed: string | null = null;
    function boundAt(
      from: number,
      to: number,
    ): readonly IAutoMovieStagedBound[] {
      const found: ReturnType<typeof AutoMovieKinematicsMotionBounding.bound> = AutoMovieKinematicsMotionBounding.bound(
        {
          motion,
          interval: { start: from, end: to },
          bodies: Int32Array.of(number),
          links: true,
        },
      );
      if (found.success) return found.value;
      failed = found.errors[0]!.reason;
      return [];
    }
    function volume(second: number): IAutoMovieStagedBound | undefined {
      return boundAt(second, second).find(({ link }): boolean => link === -1);
    }
    const size: number = Math.max(0, ...present.flatMap((part): number[] => [part.start, part.end].map((
      second,
    ): number => {
      const whole: IAutoMovieStagedBound | undefined = volume(second);
      return whole ? AutoMovieGeometryVector3.distance(whole.least, whole.most) : 0;
    })));
    if (failed === null && (size === 0 || size === Infinity)) {
      fault(
        "A body with an extent",
        size
          ? "This body has no end, so no speed is small beside its size."
          : "This body has one link without a solid, so it has no size.",
        "Give its rig the solids that it has, or leave it out.",
      );
      continue;
    }
    const measures: IStillMeasure[] = [{
      bound: (from, to): number => bodySpeedBound(rig, boundAt(from, to)),
      speed: (second): number => {
        const last: boolean = present.some((part): boolean => part.end === second);
        const state: IAutoMovieStagedSampleBody =
          player.read({ second, rates: true, ...(last ? { side: "left" } : {}) }).bodies[number]!;
        return (state.type === "present" ? bodySpeed(rig, state) : null) ?? bodySpeedBound(rig, boundAt(second, second));
      },
      change: (from, to): number => bodySpeedChange(rig, boundAt(from, to), (to - from) / 2),
    }];
    const parts: Map<number, IAutoMovieStagedLoose[]> = new Map();
    for (const block of loose)
      parts.set(block.part, [...parts.get(block.part) ?? [], block]);
    for (const blocks of parts.values()) measures.push(looseMeasure(blocks));

    let open: boolean = false;
    for (const part of present) for (
      const free of
      outside(part, holds.filter((
      hold,
    ): boolean => hold.subject === subject))
    ) {
      if (free.end - free.start < shortest) continue;
      const still: readonly IAutoMovieMotionInterval[] = stillSpans(
        free,
        shortest,
        relativeSpeed * size,
        measures,
      );
      open ||=
        still.length !== 1 || still[0]!.start > free.start || still[0]!.end < free.end;
      for (const span of still) {
        const whole: IAutoMovieStagedBound = volume(
          span.start + (span.end - span.start) / 2,
        )!;
        spans.push({
          subject,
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
    if (failed !== null)
      fault("A body whose speed has a bound", failed, "Compile the staging again.");
    else if (open && rig.rig.links.some(({ mass }): boolean => mass === null))
      fault("A body whose links state their masses",
        "Some part of this body moves, and without the masses nobody can tell whether the body as a whole does.",
        "State the mass of every link of its rig.");
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: spans };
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
