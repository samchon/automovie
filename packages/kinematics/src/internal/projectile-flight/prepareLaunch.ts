import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Turning,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import type { IFlightBody } from "./IFlightBody";
import type { IRelease } from "./IRelease";
import type { IThrower } from "./IThrower";
import { armTurns } from "./armTurns";
import { drawMiss } from "./drawMiss";
import { missDeviation } from "./missDeviation";
import { scatterArrival } from "./scatterArrival";

export function prepareLaunch(
  release: Omit<IRelease, "props"> &
    { readonly props: Pick<IRelease["props"], "aim" | "attitude"> & Partial<Pick<IRelease["props"], "sides">> },
  reader: Reader,
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  { body, sphere }: Pick<IFlightBody, "body" | "sphere">,
  thrower: IThrower,
):IAutoMovieResult<Launch, IAutoMovieCompilerFinding, null> {
  type FrameResult = IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
  const { time, row, prop, frame, props } = release;
  const { aim, attitude } = props;
  const { position, rotation } = frame;
  const path: string[] = [...row.occurrence.path, "aim"];
  function targetFrame(target: Target, filmSecond: number): FrameResult {
    if (target.type === "world") return { success: true, value: structuredClone(target.transform) };
    const instant: Reader.IInstant = filmSecond === time ? { filmSecond, side: "left" } : { filmSecond };
    const sample: ReturnType<Reader["read"]> = reader.read(instant);
    if (!sample.success) return sample;
    const pose: Reader.ISample = sample.value;
    const actors: readonly Reader.ISubject[] = pose.performers;
    const actor: Reader.ISubject | undefined = actors.find((item) => item.id === row.performer);
    if (!actor) return motionFailure("motion.flight", "reference", row.performer,
      "the acting performer at the target instant", "No actor owns the requested frame.", path);
    function locate(id: string, name?: string): FrameResult {
      const other = releases.get(id);
      if (other && (other.time < filmSecond || (other.time === filmSecond && instant.side !== "left")))
        return motionFailure("motion.flight", "conflict", id, "an independent target",
          "The target frame depends on an unresolved flight.", path);
      const owner: Reader.ISubject | undefined = actors.find((item) => item.id === id);
      if (!owner) {
        const result: ReturnType<typeof sampleProp> = sampleProp(reader, pose, instant, id, name);
        if (result && "rotation" in result) return { success: true, value: result };
      } else {
        const value: Frame | undefined = name === undefined ? owner.root : retainedPropsOf(reader)?.carrier?.(id, name, instant, owner);
        if (value) return { success: true, value };
      }
      return motionFailure("motion.flight", "reference", name ?? id, "an oriented target frame",
        "The target has no retained world frame at the required instant.", path);
    }
    return resolveFrame(actor, target, locate, rigsOf(reader), retainedPropsOf(reader));
  }

  if (sphere && attitude && attitude.kind !== "fixed")
    return motionFailure("motion.flight", "service", prop, "a flight orientation that the shape can show",
      "A sphere launch retains its displayed orientation.", path);
  if (attitude && "rotation" in attitude && attitude.rotation &&
      Q.angle(attitude.rotation, rotation) > Film.FILM_SITE_ATTITUDE * Q.DEG2RAD)
    return motionFailure("motion.flight", "conflict", prop, "the displayed release rotation",
      "The authored attitude jumps at the release.", path);
  if (attitude?.kind === "spin" &&
      (Math.hypot(attitude.axis.x, attitude.axis.y, attitude.axis.z) <= 0 ||
        Math3.overflowsBinary64(Math.abs(attitude.rate) * (reader.interval.end - time))))
    return motionFailure("motion.flight", "range", prop, "a nonzero spin axis and finite angular travel",
      "The spin cannot be evaluated over the film interval.", path);

  const origin: Vector = sphere ? V.add(position, Q.rotateVector(rotation, sphere.centre)) : position;
  const medium: Parameters<typeof Air.solveAimedFlight>[2] = body?.drag && { ...body.drag, mass: body.mass };
  let planned: Launch["aim"];
  let seconds: number | undefined;
  let velocity: Vector;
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
    let radius: number = 0;
    if (aim.type === "speed") planned = structuredClone(aim);
    else {
      let tolerance: number | undefined = aim.tolerance;
      if (tolerance === undefined) for (const { key, source, unit, value } of row.defaults) {
        if (key !== "contact.touch") continue;
        if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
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
      radius = tolerance;
      const arrival: number = aim.type === "target" ? time + aim.duration : time;
      if (aim.type === "target" && (arrival <= time || Math3.overflowsBinary64(arrival)))
        return motionFailure("motion.flight", "range", prop, "a later arrival on the film clock",
          "The requested arrival is indistinguishable from release or outside the clock.", path);
      const target: FrameResult = targetFrame(aim.target, arrival);
      if (!target.success) return target;
      const point: Vector = target.value.position;
      if (aim.type === "target") planned = { point, duration: aim.duration };
      else {
        let elevation: number;
        if (typeof aim.elevation === "number") elevation = aim.elevation;
        else {
          // Without a seed or a skill the performance hits the number aimed at.
          const { key, value, bound, deviation } = aim.elevation;
          const spread: number | null = missDeviation(deviation, thrower);
          elevation = value + (thrower.seed === undefined || spread === null ? 0
            : drawMiss(thrower.seed, row, key, spread, bound)[0]);
        }
        planned = { type: "angle", point, elevation };
      }
    }
    let flight: ReturnType<typeof Air.solveAimedFlight> = Air.solveAimedFlight(origin, planned, medium);
    if (flight && radius > 0) {
      const drawn: Vector = scatterArrival(thrower, row, origin, planned.point, flight.time, radius);
      if (drawn !== planned.point) {
        planned = "type" in planned && planned.type === "angle" ? { ...planned, scattered: drawn } : { ...planned, point: drawn };
        flight = Air.solveAimedFlight(origin, planned, medium);
      }
    }
    if (!flight) return motionFailure("motion.flight", "infeasible", prop, "an aim that the release admits",
      medium ? "Against the drag of the air no flight meets the aim." : "The aim admits no positive flight time.", path);
    velocity = flight.velocity;
    seconds = flight.time;
  }

  let turning: Launch["attitude"];
  if (attitude?.kind === "turns") {
    const side: AutoMovieHumanSide | undefined = props.sides?.[0];
    const sample: ReturnType<Reader["read"]> = reader.read({ filmSecond: time, side: "left" });
    if (!sample.success) return sample;
    const actor: Reader.ISubject | undefined = sample.value.performers.find((item) => item.id === row.performer);
    if (seconds === undefined || !side || !actor) return motionFailure("motion.flight", "reference", prop,
      "a target and a throwing arm", "Whole half turns need the seconds of the flight and the arm that turns the prop.", path);
    const spin: ReturnType<typeof armTurns> = armTurns(actor, side, origin, rotation, velocity, seconds);
    if (!spin) return motionFailure("motion.flight", "reference", prop, "an arm that swings the prop",
      "The release has no posed shoulder, or the prop leaves along the arm.", path);
    turning = spin;
  } else if (attitude?.kind === "velocity") {
    const nose: Vector = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const speed: number = V.length(velocity);
    const off: number = Math.atan2(V.length(V.cross(nose, velocity)), V.dot(nose, velocity)) * Turning.RAD2DEG;
    if (speed === 0 || off > Film.FILM_SITE_ATTITUDE)
      return motionFailure("motion.flight", "conflict", prop, "a prop whose +Z points along its launch",
        "The nose would jump onto the velocity at the release.", path);
    turning = attitude;
  } else if (attitude) turning = { ...attitude, rotation };
  return { success: true, value: {
    prop, time: time - row.entry, point: position, rotation, velocity,
    ...(sphere && { sphere }), ...(planned && { aim: planned }), ...(turning && { attitude: turning }),
  } };
}
