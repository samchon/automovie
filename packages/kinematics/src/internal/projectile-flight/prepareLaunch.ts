import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import type { IRelease } from "./IRelease";
import { aimVelocity } from "./aimVelocity";

type Result<Value> = IAutoMovieResult<Value, IAutoMovieCompilerFinding, null>;

export function prepareLaunch(
  release: IRelease,
  reader: Reader,
  releases: ReadonlyMap<string, IRelease>,
  sphere?: Launch.ISphere,
): Result<Launch> {
  const { time, row, prop, frame, props } = release;
  const { aim, attitude } = props;
  const { position, rotation } = frame;
  const path = [...row.occurrence.path, "aim"];
  function targetFrame(target: Target, filmSecond: number): Result<Frame> {
    if (target.type === "world") return { success: true, value: structuredClone(target.transform) };
    const instant: Reader.IInstant = filmSecond === time ? { filmSecond, side: "left" } : { filmSecond };
    const sample = reader.read(instant);
    if (!sample.success) return sample;
    const actors = sample.value.performers;
    const actor = actors.find((item) => item.id === row.performer);
    if (!actor) return motionFailure("motion.flight", "reference", row.performer,
      "the acting performer at the target instant", "No actor owns the requested frame.", path);
    function locate(id: string, name?: string): Result<Frame> {
      const other = releases.get(id);
      if (other && (other.time < filmSecond || (other.time === filmSecond && instant.side !== "left")))
        return motionFailure("motion.flight", "conflict", id, "an independent target",
          "The target frame depends on an unresolved flight.", path);
      const owner = actors.find((item) => item.id === id);
      if (!owner) {
        const result = reader.prop(id, instant, name);
        if (result.success) return result;
      } else {
        const value = name === undefined ? owner.root : retainedPropsOf(reader)?.carrier?.(id, name, instant, owner);
        if (value) return { success: true, value };
      }
      return motionFailure("motion.flight", "reference", name ?? id, "an oriented target frame",
        "The target has no retained world frame at the required instant.", path);
    }
    return resolveFrame(actor, target, locate, rigsOf(reader));
  }

  if (attitude?.kind === "turns" || attitude?.kind === "velocity" || (sphere && attitude?.kind === "spin"))
    return motionFailure("motion.flight", "service", prop, "a determined flight orientation",
      sphere ? "A sphere launch retains its displayed orientation." :
        "The release supplies no measured turning arm or velocity-aligned roll.", path);
  if (attitude?.rotation) {
    const q = attitude.rotation;
    const sign: number = q.w === rotation.w && q.x === rotation.x && q.y === rotation.y && q.z === rotation.z ? 1 : -1;
    if (q.w !== sign * rotation.w || q.x !== sign * rotation.x || q.y !== sign * rotation.y || q.z !== sign * rotation.z)
      return motionFailure("motion.flight", "conflict", prop, "the displayed release rotation",
        "The authored attitude jumps at the release.", path);
  }
  if (attitude?.kind === "spin" && (!(V.length(attitude.axis) > 0) ||
      !(Math.abs(attitude.rate) * (reader.interval.end - time) <= Number.MAX_VALUE)))
    return motionFailure("motion.flight", "range", prop, "a nonzero spin axis and finite angular travel",
      "The spin cannot be evaluated over the film interval.", path);

  let planned: Launch["aim"];
  let velocity: Vector | null;
  if (aim.type === "velocity") {
    if (aim.frame) {
      const frame = targetFrame(aim.frame, time);
      if (!frame.success) return frame;
      velocity = Q.rotateVector(frame.value.rotation, aim.velocity);
    } else velocity = { ...aim.velocity };
  } else {
    if (aim.type === "inherit" || aim.type === "rebound")
      return motionFailure("motion.flight", "service", prop, "a resolved material handoff",
        "No measured grip trajectory determines this launch.", path);
    if (aim.type === "speed") planned = structuredClone(aim);
    else {
      const tolerance = aim.tolerance ?? row.defaults.find((entry) => entry.key === "contact.touch")?.value;
      if (tolerance !== 0 || (aim.type === "angle" && typeof aim.elevation !== "number"))
        return motionFailure("motion.flight", "service", prop, "a resolved aim without pending scatter",
          "The required skill variation has no prepared draw.", path);
      const arrival: number = aim.type === "target" ? time + aim.duration : time;
      if (aim.type === "target" && !(arrival > time && arrival <= Number.MAX_VALUE))
        return motionFailure("motion.flight", "range", prop, "a later arrival on the film clock",
          "The requested arrival is indistinguishable from release or outside the clock.", path);
      const target = targetFrame(aim.target, arrival);
      if (!target.success) return target;
      const point: Vector = target.value.position;
      if (aim.type === "target") planned = { point, duration: aim.duration };
      else if (typeof aim.elevation === "number") planned = { type: "angle", point, elevation: aim.elevation };
      else return motionFailure("motion.flight", "service", prop, "a resolved elevation",
        "The elevation is still a distribution.", path);
    }
    const origin: Vector = sphere ? V.add(position, Q.rotateVector(rotation, sphere.centre)) : position;
    velocity = aimVelocity(origin, planned);
    if (!velocity) return motionFailure("motion.flight", "range", prop, "a reachable drag-free aim",
      "The release constraints admit no resolved positive flight time.", path);
  }
  return { success: true, value: {
    prop, time: time - row.entry, point: position, rotation, velocity,
    ...(sphere && { sphere }), ...(planned && { aim: planned }),
    ...(attitude && { attitude: { ...attitude, rotation } }),
  } };
}
