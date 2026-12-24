import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionEntityVerdicts as Entity,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieProductionFrameRate as Rate,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { readPhysicalShape } from "../performance/readPhysicalShape";
import { auditTimes } from "./auditTimes";
import { prepareContinuity } from "./prepareContinuity";
import { worldJoints } from "./worldJoints";

export function entityVerdicts(
  reader: Reader,
  subject: string,
  rate: Rate,
  stances: readonly Entity.IStance[],
  ground: (x: number, z: number) => number,
): ReturnType<Motion["audit"]["humanVerdicts"]> {
  const grid = auditTimes(reader, rate, reader.interval);
  const missing = (reason: string) => motionFailure(
    "motion.entityVerdicts",
    "uncertain",
    subject,
    "posed colliders, links and declared effector sites over at least three observations",
    reason,
  );
  if (!grid) return missing("The frame schedule is unavailable.");
  const times = new Set(grid);
  for (const stance of stances) {
    if (!(stance.start <=
      stance.end))
      return missing("An effector window is invalid.");
    for (const t of [stance.start, stance.end])
      if (reader.interval.start <= t && t <= reader.interval.end) times.add(t);
  }
  if (times.size < 3)
    return missing("Downward acceleration requires three positions.");
  const path = prepareContinuity(reader, subject, false);
  const anchors = new Map<Entity.IStance, Vector>();
  const worst = new Map<string, Map<string, Human.IFinding>>();
  let valid = true;
  function record(
    check: string,
    where: string,
    time: number,
    value: number,
    limit: number,
  ): void {
    if (!Number.isFinite(value)) {
      valid = false;
      return;
    }
    let byWhere = worst.get(check);
    const prior = byWhere?.get(where);
    if (value > limit && value > (prior?.value ?? 0)) {
      if (!byWhere) worst.set(check, byWhere = new Map());
      byWhere.set(where, {
        check,
        subject,
        where,
        time,
        value,
        limit,
        act: "",
        instance: 0,
      });
    }
  }
  let previous: { time: number; y: number } | undefined;
  let incoming: { duration: number; speed: number } | undefined;
  const down = { x: 0, y: -1, z: 0 };
  for (const time of [...times].sort((a, b) => a - b)) {
    const sample = reader.read({ filmSecond: time });
    if (!sample.success) return sample;
    const performers = sample.value.performers;
    let row: Reader.ISubject | undefined;
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === subject) {
        row = performers[i]!;
        break;
      }
    }
    const observed = row && path.observe(time, worldJoints(row));
    if (path.failure) return path.failure;
    if (!row || !observed) return missing("No consistent set of link frames.");
    const shapes = sample.value.shapes;
    let solidCount = 0;
    for (let i = 0; i < shapes.length; ++i) {
      const shape = shapes[i]!;
      if (shape.entryId !== subject) continue;
      ++solidCount;
      const solid = readPhysicalShape(shape);
      if (!solid) return missing("The moving part has no physical shape.");
      const low = Geometry.preparePhysicalShapeSupport(solid)(
        shape.frame,
        down,
      );
      record(
        "floor",
        shape.partId ?? shape.id,
        time,
        ground(low.x, low.z) - low.y,
        Film.FILM_RIGID,
      );
    }
    if (!solidCount) return missing("The entity has no retained solids.");
    const frames = row.frames;
    for (let s = 0; s < stances.length; ++s) {
      const stance = stances[s]!;
      if (stance.start > time || time > stance.end) continue;
      let match: Reader.IFrame | undefined;
      let matchCount = 0;
      for (let i = 0; i < frames.length; ++i) {
        const f = frames[i]!;
        if (
          f.type === "site" &&
          f.performer === subject &&
          f.path.length === 1 &&
          f.path[0] === stance.effector
        ) {
          match = f;
          if (++matchCount > 1) break;
        }
      }
      if (matchCount !== 1 || !match)
        return missing("A planted effector lacks a unique retained site.");
      const p = match.world.translation;
      let start = anchors.get(stance);
      if (!start) anchors.set(stance, start = p);
      record(
        "slip",
        stance.effector,
        time,
        V.horizontalDistance(start, p),
        Film.FILM_SLIP,
      );
      record(
        "lift",
        stance.effector,
        time,
        p.y - ground(p.x, p.z),
        Film.FILM_SLIP,
      );
    }
    // Second difference of root height. The two secants are centred a
    // half-sum of the adjacent frame durations apart, including stance cuts.
    const y = row.root.position.y;
    if (previous) {
      const duration = time - previous.time;
      const speed = (y - previous.y) / duration;
      if (incoming) record("pull", "root", previous.time,
        2 * (incoming.speed - speed) / (incoming.duration + duration), Gravity.STANDARD);
      incoming = { duration, speed };
    }
    previous = { time, y };
  }
  if (!valid) return missing("An entity measurement is unrepresentable.");
  for (const row of path.findings.values())
    record(row.check, row.where, row.time, row.value, row.limit);
  const findings: Human.IFinding[] = [];
  for (const byWhere of worst.values())
    for (const finding of byWhere.values()) findings.push(finding);
  findings.sort((a, b) => a.time - b.time || a.check.localeCompare(b.check));
  return { success: true, value: { clean: !findings.length, findings } };
}
