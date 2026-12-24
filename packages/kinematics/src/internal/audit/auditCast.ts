import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieProductionFrameRate as Rate,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { auditTimes } from "./auditTimes";
import type { humanSignature } from "./humanSignature";
import { placeFinding } from "./placeFinding";
import { planBearings } from "./planBearings";
import { prepareDisplayedCast } from "./prepareDisplayedCast";
import { prepareHumanAudit } from "./prepareHumanAudit";
import { preparePairs } from "./preparePairs";

export function auditCast(
  reader: Reader,
  rate: Rate,
  interval: Reader["interval"],
  full: boolean,
  display?: Motion.IDisplayedCast,
): IAutoMovieResult<{
  report: Human.IReport;
  checks: Motion.ICheck[];
  times: number[];
  ids: string[];
}, IAutoMovieCompilerFinding, null> {
  const grid = auditTimes(reader, rate, interval);
  if (!grid) return motionFailure("motion.audit", "range", null, "a covered positive-rate grid",
    "The sampling interval or rate is invalid.");
  const { tracks, times, missing } = planBearings(reader, grid);
  const ids = new Set<string>();
  const people = new Map<string, ReturnType<typeof prepareHumanAudit>>();
  const pairs = new Map<string, ReturnType<typeof preparePairs>>();
  const partners = new Map<string, Human.IFinding>();
  const unended: string[] = [];
  const rigs = rigsOf(reader);
  const basePerformers = new Set<string>();
  for (let i = 0; i < reader.actions.length; ++i) {
    const a = reader.actions[i]!;
    if (a.entryBase || a.exitBase) basePerformers.add(a.performer);
  }
  const decoded = display && prepareDisplayedCast(display, rigs);
  for (const time of times) {
    const sample = reader.read({ filmSecond: time });
    if (!sample.success) return sample;
    const current = new Map<string, ReturnType<typeof humanSignature>>();
    const humans = new Set<string>();
    for (let i = 0; i < sample.value.performers.length; ++i) {
      const row = sample.value.performers[i]!;
      const { id } = row;
      ids.add(id);
      if (
        rigs?.get(id)?.human ??
        !!(row.clinical ||
        row.motion ||
        row.bones ||
        basePerformers.has(id))
      )
        humans.add(id);
    }
    const world = decoded?.begin([...humans], time);
    if (decoded && !world) return decoded.failure!;
    const posed = decoded && world ? {
      ...sample.value, performers: sample.value.performers.map((row) =>
        decoded.poses.get(row.id)?.project(row, world.get(row.id)!) ?? row),
    } : sample.value;
    for (const row of posed.performers) {
      const { id } = row;
      if (!humans.has(id)) continue;
      let person = people.get(id);
      if (!person) {
        person = prepareHumanAudit(reader, id, full, interval, decoded?.refine);
        people.set(id, person);
        const gap = missing.get(id);
        if (gap !== undefined)
          person.unresolved("balance", gap, "No representable observation inside double support.");
        if (time !== interval.start)
          person.unresolved("balance", interval.start, "Missing opening observation.");
      }
      current.set(
        id,
        person.observe(posed, row, tracks.get(id)?.(time) ?? [], world?.get(id)),
      );
      if (decoded?.failure) return decoded.failure;
      if (person.path?.failure) return person.path.failure;
    }
    for (const [id, person] of people) if (!current.has(id))
      person.unresolved("balance", time, "The performer is absent at a requested instant.");
    if (!full) continue;
    if (people.size > 1) {
      const order = [...people.keys()];
      for (let i = 0; i < order.length; ++i) {
        const a = order[i]!;
        const one = people.get(a)!;
        const first = current.get(a);
        for (let j = i + 1; j < order.length; ++j) {
          const b = order[j]!;
          const key = a + "+" + b;
          const other = people.get(b)!;
          const second = current.get(b);
          if (!pairs.has(key) && one.profile && other.profile)
            pairs.set(key, preparePairs(one.profile, other.profile));
          const result = first &&
            second &&
            pairs.get(key)?.(first.joints, second.joints);
          if (!result) {
            one.unresolved(
              "partner",
              time,
              "Missing physical evidence for " + key + ".",
              key,
            );
            continue;
          }
          if (
            result.depth > Film.FILM_SELF &&
            result.depth > (partners.get(key)?.value ??
            0)
          )
            partners.set(key, placeFinding(reader, key, time, "partner", result.where, result.depth, Film.FILM_SELF, a));
        }
      }
    }
    if (time === reader.interval.end) for (const flight of sample.value.flights) {
      const launch = reader.interactions.filter((row) => row.kind === "release" &&
        row.object === flight.prop && row.filmSecond <= time).at(-1);
      if (!launch) return motionFailure("motion.humanVerdicts", "reference", flight.prop,
        "a retained launch instant", "An active flight has no recorded release.");
      unended.push(flight.prop + "@" + launch.filmSecond);
    }
  }
  if (full && !people.size) return motionFailure("motion.humanVerdicts", "reference", null,
    "an observed Human performer", "No Human poses were retained.");
  const checks: Motion.ICheck[] = [];
  const findings: Human.IFinding[] = [];
  for (const person of people.values()) {
    checks.push(person.finish());
    if (!full) continue;
    findings.push(...person.faults, ...person.worst.values());
    if (person.path) findings.push(...person.path.findings.values());
  }
  findings.push(...partners.values());
  const errors = [...people.values()].flatMap((p) => [...p.errors.values()]);
  const report = {
    clean: !findings.length && !errors.length,
    findings,
    errors,
    unended,
  };
  return { success: true, value: { checks, report, times, ids: [...ids] } };
}
