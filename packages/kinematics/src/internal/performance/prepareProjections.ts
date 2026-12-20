import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { readTether } from "./readTether";

type Services = Pick<Reader, "tether" | "aim" | "bearing" | "fracture">;

function refuse(
  performer: string, act: string, axis: string, value: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionError>> {
  return { success: false, value: null, errors: [{
    domain: "motion", kind: "participant", severity: "error", performer, act, instance: 1,
    path: "", segments: [axis], sources: [], iterations: [], axis, value, feasible: null,
    expected: "a retained " + axis, reason: "The request cannot be resolved at this instant.",
    fix: "Select a covered instant and a declared " + axis + ".",
  }] };
}

function active(start: number, end: number, instant: Reader.IInstant): boolean {
  return instant.side === "left" ? start < instant.filmSecond && instant.filmSecond <= end
    : start <= instant.filmSecond && instant.filmSecond < end;
}

function direction(point: Vector, normal: Vector) {
  const size = V.length(normal);
  if (!(size > 0 && Number.isFinite(size) && [point.x, point.y, point.z].every(Number.isFinite))) return null;
  return { point: { ...point }, normal: V.normalize(normal) };
}

export function prepareProjections(
  data: Pick<Reader, "contacts" | "custody" | "interactions">,
  props: IPerformanceSnapshot["props"],
  read: Reader["read"],
  retained?: Services,
): Services {
  const declarations = new Map(props.map((prop) => [prop.id, prop]));
  function site(sample: Reader.ISample, id: string, name: string) {
    const actor = sample.performers.find((row) => row.id === id);
    const socket = actor?.frames.find((row) => row.type === "site" &&
      row.path.length === 1 && row.path[0] === name);
    if (socket) return direction(socket.world.translation,
      Q.rotateVector(socket.world.rotation, { x: 0, y: 1, z: 0 }));
    const prop = declarations.get(id);
    if (!prop || !Object.hasOwn(prop.points, name)) return null;
    const point = prop.points[name]!;
    let frame: Frame = prop.frame;
    if (prop.worn) {
      const { subject, bone, offset } = prop.worn;
      const anchor = sample.performers.find((row) => row.id === subject)?.frames.find((row) =>
        row.type === "joint" && row.path.length === 1 && row.path[0] === bone);
      if (!anchor) return null;
      frame = Rigid.prepareCompose({ position: anchor.world.translation, rotation: anchor.world.rotation })(offset);
    } else if (prop.held || prop.mounted) return null;
    return direction(Rigid.preparePoint(frame)(point.point), Q.rotateVector(frame.rotation, point.normal));
  }
  return {
    tether(prop, id, instant) {
      const sample = read(instant);
      if (!sample.success) return refuse(prop, "tether", "instant", String(instant.filmSecond));
      if (retained) return retained.tether(prop, id, instant);
      const line = declarations.get(prop)?.tethers?.find((item) => item.id === id);
      if (!line) return refuse(prop, "tether", "tether", id);
      const from = site(sample.value, prop, line.from);
      const to = site(sample.value, line.to.prop, line.to.point);
      if (!from || !to) return refuse(prop, "tether", "point", !from ? line.from : line.to.point);
      let length = line.length.metres;
      if (line.length.kind === "driven") {
        const end = line.length.articulation;
        const travel = sample.value.performers.find((item) => item.id === end.prop)?.travel
          .find((item) => item.joint === end.point || item.channel === end.point);
        if (!travel) return refuse(prop, "tether", "articulation", end.point);
        length = Math.max(0, length - line.length.per * travel.value);
      }
      const span = readTether(from.point, to.point, length);
      return span ? { success: true, value: span } : refuse(prop, "tether", "length", String(length));
    },
    bearing(performer, instant) {
      const sample = read(instant);
      if (!sample.success || !sample.value.performers.some((row) => row.id === performer))
        return refuse(performer, "bearing", "performer", performer);
      if (retained) return retained.bearing(performer, instant);
      const load = data.contacts.filter((row) => row.performer === performer && row.kind !== "strike" &&
        active(row.start, row.end, instant));
      function arm(side: "left" | "right"): boolean {
        return load.some(({ part }) => part === side + "Hand" || part === side + "UpperArm" ||
          part === side + "LowerArm") || props.some(({ held, id }) => held?.subject === performer &&
            held.side === side && !data.custody.some((row) => row.prop === id &&
              row.interval.start <= instant.filmSecond && !active(row.interval.start, row.interval.end, instant)));
      }
      return { success: true, value: { leftArm: arm("left"), rightArm: arm("right"),
        trunk: load.some(({ part }) => part === "chest" || part === "back" || part === "seat") } };
    },
    aim(performer, target, instant) {
      const sample = read(instant);
      const actor = sample.value?.performers.find((row) => row.id === performer);
      if (!sample.success || !actor) return refuse(performer, "aim", "performer", performer);
      if (retained) return retained.aim(performer, target, instant);
      if (target.kind === "prop") {
        const value = site(sample.value, target.subject, target.point);
        return value ? { success: true, value } : refuse(performer, "aim", "point", target.point);
      }
      if (target.kind !== "point" || target.frame === "stature")
        return refuse(performer, "aim", "measurement", target.kind);
      const local = target.frame === "performer";
      const point = local ? Rigid.preparePoint(actor.root)(target.at) : target.at;
      const normal = !target.normal ? V.subtract(actor.root.position, point)
        : local ? Q.rotateVector(actor.root.rotation, target.normal) : target.normal;
      const value = direction(point, normal);
      return value ? { success: true, value } : refuse(performer, "aim", "normal", target.kind);
    },
    fracture(request, instant) {
      const sample = read(instant);
      if (!sample.success) return sample;
      if (retained) return retained.fracture(request, instant);
      const hit = data.interactions.find((row) => row.id === request.hit &&
        row.target === request.subject && row.kind === "hit");
      if (!hit || instant.filmSecond < hit.filmSecond ||
          (instant.side === "left" && instant.filmSecond === hit.filmSecond)) return { success: true, value: null };
      return motionFailure("motion.fracture", "service", request.subject,
        "a retained breakable model", "The struck subject lacks a retained fracture projection.");
    },
  };
}
