import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import type { IRelease } from "./IRelease";
import { aimVelocity } from "./aimVelocity";

export function prepareLaunch(
  release: Omit<IRelease, "props"> & { readonly props: Pick<IRelease["props"], "aim" | "attitude"> },
  reader: Reader,
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  sphere?: Launch.ISphere,
): IAutoMovieResult<Launch, IAutoMovieCompilerFinding, null> {
  type FrameResult = IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
  const { time, row, prop, frame, props } = release;
  const { aim, attitude } = props;
  const { position, rotation } = frame;
  const path: string[] = [...row.occurrence.path, "aim"];
  function targetFrame(target: Target, filmSecond: number): FrameResult {
    if (target.type === "world")
      return { success: true, value: structuredClone(target.transform) };
    const instant: Reader.IInstant = filmSecond === time
      ? { filmSecond, side: "left" }
      : { filmSecond };
    const sample: ReturnType<Reader["read"]> = reader.read(instant);
    if (!sample.success) return sample;
    const pose: Reader.ISample = sample.value;
    const actors: readonly Reader.ISubject[] = pose.performers;
    const actor: Reader.ISubject | undefined = actors.find(
      (item) => item.id === row.performer,
    );
    if (!actor) return motionFailure("motion.flight", "reference", row.performer,
      "the acting performer at the target instant", "No actor owns the requested frame.", path);
    function locate(id: string, name?: string): FrameResult {
      const other = releases.get(id);
      if (
        other &&
        (other.time < filmSecond ||
        (other.time === filmSecond &&
        instant.side !== "left"))
      )
        return motionFailure("motion.flight", "conflict", id, "an independent target",
          "The target frame depends on an unresolved flight.", path);
      const owner: Reader.ISubject | undefined = actors.find(
        (item) => item.id === id,
      );
      if (!owner) {
        const result: ReturnType<typeof sampleProp> = sampleProp(
          reader,
          pose,
          instant,
          id,
          name,
        );
        if (result && "rotation" in result)
          return { success: true, value: result };
      } else {
        const value: Frame | undefined = name === undefined
          ? owner.root
          : retainedPropsOf(reader)?.carrier?.(id, name, instant, owner);
        if (value) return { success: true, value };
      }
      return motionFailure(
        "motion.flight",
        "reference",
        name ?? id,
        "an oriented target frame",
        "The target has no retained world frame at the required instant.",
        path,
      );
    }
    return resolveFrame(
      actor,
      target,
      locate,
      rigsOf(reader),
      retainedPropsOf(reader),
    );
  }

  if (
    attitude?.kind === "turns" ||
    attitude?.kind === "velocity" ||
    (sphere &&
    attitude?.kind === "spin")
  )
    return motionFailure("motion.flight", "service", prop, "a determined flight orientation",
      sphere ? "A sphere launch retains its displayed orientation." :
        "The release supplies no measured turning arm or velocity-aligned roll.", path);
  if (attitude?.rotation) {
    const q: Frame["rotation"] = attitude.rotation;
    const sign: number = q.w === rotation.w && q.x === rotation.x && q.y === rotation.y && q.z === rotation.z
      ? 1
      : -1;
    if (
      q.w !== sign * rotation.w ||
      q.x !== sign * rotation.x ||
      q.y !== sign * rotation.y ||
      q.z !== sign * rotation.z
    )
      return motionFailure("motion.flight", "conflict", prop, "the displayed release rotation",
        "The authored attitude jumps at the release.", path);
  }
  if (attitude?.kind === "spin" &&
      (Math.hypot(attitude.axis.x, attitude.axis.y, attitude.axis.z) <= 0 ||
        Math3.overflowsBinary64(Math.abs(attitude.rate) * (reader.interval.end - time))))
    return motionFailure("motion.flight", "range", prop, "a nonzero spin axis and finite angular travel",
      "The spin cannot be evaluated over the film interval.", path);

  let planned: Launch["aim"];
  let velocity: Vector | null;
  if (aim.type === "velocity") {
    if (aim.frame) {
      const axes: FrameResult = targetFrame(aim.frame, time);
      if (!axes.success) return axes;
      velocity = Q.rotateVector(axes.value.rotation, aim.velocity);
    } else velocity = { ...aim.velocity };
  } else {
    if (aim.type === "inherit" || aim.type === "rebound")
      return motionFailure("motion.flight", "service", prop, "a resolved material handoff",
        "No measured grip trajectory determines this launch.", path);
    if (aim.type === "speed") planned = structuredClone(aim);
    else {
      let tolerance: number | undefined = aim.tolerance;
      if (tolerance === undefined) for (
        const { key, source, unit, value } of
        row.defaults
      ) {
        if (key !== "contact.touch") continue;
        if (
          source.type === "provisional" ||
          !(source.type === "cited" ? source.citation : source.formula).trim()
        )
          return motionFailure("motion.flight", "service", key, "a sourced contact tolerance",
            "The default has no applicable measurement or derivation.", [...path, key]);
        if (unit !== "m" || typeof value !== "number" || value < 0)
          return motionFailure("motion.flight", "range", key, "a finite nonnegative distance in metres",
            "The default cannot describe the target radius.", [...path, key]);
        if (tolerance !== undefined && tolerance !== value)
          return motionFailure("motion.flight", "conflict", key, "a unique contact tolerance",
            "The occurrence has incompatible target radii.", [...path, key]);
        tolerance = value;
      }
      if (tolerance === undefined)
        return motionFailure("motion.flight", "reference", prop, "an authored tolerance or a sourced contact.touch",
          "The target has no admitted contact radius.", [...path, "tolerance"]);
      if (tolerance < 0)
        return motionFailure("motion.flight", "range", prop, "a finite nonnegative tolerance in metres",
          "The target radius is outside its domain.", [...path, "tolerance"]);
      if (tolerance !== 0)
        return motionFailure("motion.flight", "service", prop, "a resolved aim without pending scatter",
          "The required skill variation has no prepared draw.", path);
      const arrival: number = aim.type === "target"
        ? time + aim.duration
        : time;
      if (
        aim.type === "target" &&
        (arrival <= time ||
        Math3.overflowsBinary64(arrival))
      )
        return motionFailure("motion.flight", "range", prop, "a later arrival on the film clock",
          "The requested arrival is indistinguishable from release or outside the clock.", path);
      const target: FrameResult = targetFrame(aim.target, arrival);
      if (!target.success) return target;
      const point: Vector = target.value.position;
      if (aim.type === "target") planned = { point, duration: aim.duration };
      else if (typeof aim.elevation === "number")
        planned = { type: "angle", point, elevation: aim.elevation };
      else return motionFailure("motion.flight", "service", prop, "a resolved elevation",
        "The elevation is still a distribution.", path);
    }
    const origin: Vector = sphere
      ? V.add(position, Q.rotateVector(rotation, sphere.centre))
      : position;
    velocity = aimVelocity(origin, planned);
    if (!velocity) return motionFailure("motion.flight", "range", prop, "a reachable drag-free aim",
      "The release constraints admit no resolved positive flight time.", path);
  }
  return {
    success: true,
    value: {
      prop,
      time: time - row.entry,
      point: position,
      rotation,
      velocity,
      ...(sphere && { sphere }),
      ...(planned && { aim: planned }),
      ...(attitude && { attitude: { ...attitude, rotation } }),
    },
  };
}
