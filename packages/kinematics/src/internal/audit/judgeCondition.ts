import {
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionCondition as Condition,
  IAutoMovieMotionConditionVerdict as Verdict,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export function judgeCondition(
  reader: Reader | null,
  bodies: readonly Moved.IBody[],
  condition: Condition,
): ReturnType<Motion["judge"]> {
  const missing = (value: string) => motionFailure("motion.judge", "reference", value,
    "a resolved frame, joint and interval", "A condition input is unavailable or ambiguous.");
  function time(ref: Condition["from"], fallback: number): number {
    if (ref === undefined) return fallback;
    if (typeof ref === "number") return ref;
    const events: number[] = [];
    for (const row of reader?.actions ?? []) if (row.action === ref.of) {
      if (!ref.event && row.decisive !== null) events.push(row.decisive);
      else for (const instant of row.instants)
        if (instant.name === ref.event) events.push(instant.filmSecond);
    }
    for (const cue of reader?.cues ?? [])
      if (cue.track === ref.of && cue.event === ref.event) events.push(cue.filmSecond);
    for (const body of bodies) if (body.entity?.id === ref.of)
      for (const instant of body.instants) if (instant.name === ref.event) events.push(instant.time);
    return (events[ref.index ?? 0] ?? NaN) + (ref.offset ?? 0);
  }
  const from: number = time(condition.from, 0);
  const to: number = time(condition.to, reader?.interval.end ?? bodies.reduce((end, b) => Math.max(end, b.end), 0));
  if (!(Number.isFinite(from) && Number.isFinite(to) && to > from &&
      (!reader || (from >= reader.interval.start && to <= reader.interval.end)))) return missing("interval");
  const map: Map<string, Moved.IBody> = new Map();
  for (const body of bodies) if (body.entity) {
    if (map.has(body.entity.id)) return missing(body.entity.id);
    map.set(body.entity.id, body);
  }
  function subject(id: string, at: number): Reader.ISubject | undefined {
    const row = reader?.read({ filmSecond: at });
    return row?.success ? row.value.performers.find((s) => s.id === id) : undefined;
  }
  function frame(target: Target, at: number): Frame | null {
    if (target.type === "world") return target.transform;
    if (target.type !== "root" && target.type !== "link" && target.type !== "site") return null;
    const id: string | undefined = target.entity ?? (bodies.length === 1 ? bodies[0]!.entity?.id : undefined);
    if (!id) return null;
    const body = map.get(id);
    if (target.type === "root") return body ? body.pose(at).root : subject(id, at)?.root ?? null;
    const name = target.type === "link" ? target.link : target.site;
    if (body) return body.frame(target.type, name, at);
    const found = subject(id, at)?.frames.find((item) => item.type === (target.type === "link" ? "joint" : "site") &&
      item.path.length === 1 && item.path[0] === name);
    return found ? { position: found.world.translation, rotation: found.world.rotation } : null;
  }
  const breaches: Verdict.IBreach[] = [];
  const holds: Verdict.IInterval[] = [];
  if (condition.type === "with") {
    const a = frame(condition.body, from);
    const b = frame(condition.body, to);
    const p = frame(condition.support, from);
    const q = frame(condition.support, to);
    if (!a || !b || !p || !q) return missing("support");
    const travel = V.subtract(q.position, p.position);
    const distance = V.length(travel);
    const measured = distance === 0 ? 0 :
      V.dot(V.subtract(V.subtract(b.position, a.position), travel), travel) / distance;
    if (measured < 0) breaches.push({ from, to, seconds: to, measured, required: 0,
      subject: "entity" in condition.body ? condition.body.entity ?? "body" : "body", other: condition.support.link });
    else holds.push({ from, to });
    return { success: true, value: { holds, breaches } };
  }
  const boundaries: Set<number> = new Set([from, to]);
  function mark(t: number): void {
    if (from < t && t < to) boundaries.add(t);
  }
  for (const body of bodies) {
    mark(body.start);
    mark(body.end);
    for (const instant of body.instants) mark(instant.time);
  }
  for (const action of reader?.actions ?? []) {
    mark(action.interval.start);
    mark(action.interval.end);
    for (const instant of action.instants) mark(instant.filmSecond);
  }
  const times = [...boundaries].sort((a, b) => a - b);
  const hull = Geometry.prepareConvexHull2D();
  for (let i: number = 1; i < times.length; i++) {
    const left = times[i - 1]!;
    const right = times[i]!;
    const worst: Map<string, Verdict.IBreach> = new Map();
    for (const seconds of [left, left + (right - left) / 2, right]) {
      function breach(subject: string, measured: number, required: number, other?: string): void {
        const key = JSON.stringify([subject, other]);
        const prior = worst.get(key);
        if (!prior || Math.abs(prior.measured - required) < Math.abs(measured - required))
          worst.set(key, { subject, other, seconds, measured, required, from: left, to: right });
      }
      if (condition.type === "standing" || condition.type === "at-stop") {
        const id: string = condition.subject;
        const links: [string, number][] = [];
        if (condition.type === "standing") links.push(...Object.entries(condition.links));
        else {
          const { stop, stops } = condition;
          if (stops.values[stop] === undefined) return missing(stops.link);
          links.push([stops.link, stops.values[stop]!]);
          for (const follower of stops.followers ?? []) if (follower.stop === undefined || follower.stop === stop)
            links.push([follower.link, follower.engaged]);
        }
        if (!links.length) return missing(id);
        for (const [name, required] of links) {
          const travel = subject(id, seconds)?.travel.find((item) => item.joint === name);
          const value = travel?.value ?? map.get(id)?.pose(seconds).travels[name];
          if (value === undefined) return missing(name);
          if (value !== required || (travel && travel.rate !== 0)) breach(id, value, required, name);
        }
      } else if (condition.type === "facing") {
        const a = frame(condition.body, seconds);
        const b = frame(condition.toward, seconds);
        if (!a || !b) return missing("facing");
        const f = Q.rotateVector(a.rotation, { x: 0, y: 0, z: 1 });
        const d = V.subtract(b.position, a.position);
        if (!Math.hypot(f.x, f.z) || !Math.hypot(d.x, d.z)) return missing("bearing");
        const delta = Math.atan2(d.x, d.z) - Math.atan2(f.x, f.z) - condition.aim * Math.PI / 180;
        const measured = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) * 180 / Math.PI;
        if (measured > condition.half)
          breach("entity" in condition.body ? condition.body.entity ?? "body" : "body", measured, condition.half);
      } else {
        const footprints = [];
        for (const mover of condition.movers) {
          const root = frame({ type: "root", entity: mover.subject }, seconds);
          if (!root || !mover.footprint) return missing(mover.subject);
          footprints.push({ ...mover, radius: mover.footprint.radius,
            outline: hull(mover.footprint.outline.map(Rigid.preparePoint(root))) });
        }
        for (const fixed of condition.fixed ?? []) footprints.push({ ...fixed, radius: fixed.footprint.radius,
          outline: hull(fixed.footprint.outline) });
        for (let j: number = 0; j < condition.movers.length; j++) for (let k: number = j + 1; k < footprints.length; k++) {
          const a = footprints[j]!;
          const b = footprints[k]!;
          const required = Math.max(a.margin, b.margin);
          const measured = Geometry.hullDistance2D(a.outline, b.outline) - a.radius - b.radius;
          if (measured < required) breach(a.subject, measured, required, b.subject);
        }
      }
    }
    if (worst.size) breaches.push(...worst.values());
    else {
      const last = holds[holds.length - 1];
      if (last?.to === left) holds[holds.length - 1] = { from: last.from, to: right };
      else holds.push({ from: left, to: right });
    }
  }
  return { success: true, value: { holds, breaches } };
}
