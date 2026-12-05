import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion as Q } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as V } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEngineMotionFlight as Flight } from "../../motion/AutoMovieEngineMotionFlight";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

const deg = Q.DEG2RAD;
const gravity = AutoMovieEngineGravity.STANDARD;

export function prepareFlight(
  props: Flight.IProps,
):
  | IAutoMovieMotionPreparationSuccess<Flight.IPlan>
  | IAutoMovieEngineRefusal<Flight.RefusalKind> {
  if (!props.legs.length)
    return refuseKernel("legs", "legs", 0, "Give at least one leg.");
  const orient = Q.prepareFromEuler();
  const phases: { end: number; read: (time: number) => Flight.IState }[] = [];
  const legs: Flight.ILegSpan[] = [];
  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
  let position = { ...props.start.position };
  let heading = props.start.heading * deg;
  let climb = props.start.climb * deg;
  let speed = props.start.speed;
  const startTime: number = props.start.time;
  let time: number = startTime;
  let distance = 0;
  let failure: IAutoMovieEngineRefusal<Flight.RefusalKind> | undefined;
  let axis = "";
  let trim = props.incidence ?? 0;
  function phase(
    length: number,
    target: number,
    pitch: number,
    yaw = 0,
    roll = 0,
    endTrim = props.incidence ?? 0,
    barrel = 0,
  ): void {
    if (failure || (length === 0 && target === speed)) return;
    const duration = (2 * length) / (speed + target);
    const accel = (target - speed) / duration;
    if (
      // The leg duration can overflow or vanish.
      duration <= 0 ||
      duration === Infinity ||
      accel > props.acceleration * (1 + 1e-12) ||
      -accel > props.deceleration * (1 + 1e-12)
    ) {
      failure = refuseKernel(
        "speed",
        axis + ".speed",
        target,
        "Lengthen the leg or change its end speed.",
        {
          minimum: Math.sqrt(
            Math.max(0, speed ** 2 - 2 * props.deceleration * length),
          ),
          maximum: Math.sqrt(speed ** 2 + 2 * props.acceleration * length),
          unit: "m/s",
        },
      );
      return;
    }
    const p = position,
      h = heading,
      c = climb,
      v = speed,
      s = distance,
      t = time,
      initialTrim = trim;
    const dh = yaw / length,
      dc = (pitch - c) / length;
    const twist = (roll * deg) / length;
    const circular = barrel * twist;
    if (Math.abs(circular) > 1) {
      failure = refuseKernel(
        "roll",
        axis,
        Math.abs(roll),
        "Lengthen the barrel roll to contain its circumference.",
      );
      return;
    }
    const axial = Math.sqrt(1 - circular ** 2);
    function read(second: number): Flight.IState {
      const dt = Math.max(0, Math.min(duration, second - t));
      const velocity = v + accel * dt;
      const travel = (dt * (v + velocity)) / 2;
      const share = travel / length;
      const a = h + dh * travel,
        b = c + dc * travel;
      const forward = {
        x: Math.sin(a) * Math.cos(b),
        y: Math.sin(b),
        z: Math.cos(a) * Math.cos(b),
      };
      const side = { x: Math.cos(a), y: 0, z: -Math.sin(a) };
      const up = V.cross(forward, side);
      const lateral = velocity ** 2 * dh * Math.cos(b);
      const lift = gravity * Math.cos(b) + velocity ** 2 * dc;
      const bank =
        (dh === 0 ? 0 : Math.atan2(lateral, lift) / deg) + roll * share;
      const nose = b + (initialTrim + (endTrim - initialTrim) * share) * deg;
      const rotation = orient({
        order: "YXZ",
        x: -nose / deg,
        y: a / deg,
        z: -bank,
      });
      const rollAxis = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
      const lateralRate =
        2 * velocity * accel * dh * Math.cos(b) -
        velocity ** 3 * dh * dc * Math.sin(b);
      const liftRate =
        -gravity * Math.sin(b) * dc * velocity + 2 * velocity * accel * dc;
      const bankRate =
        (roll * deg * velocity) / length +
        (dh === 0
          ? 0
          : (lift * lateralRate - lateral * liftRate) /
            (lift ** 2 + lateral ** 2));
      const result: Flight.IState = {
        distance: s + travel,
        speed: velocity,
        climb: b / deg,
        bank,
        load: Math.hypot(lift, lateral) / gravity,
        frame: {
          transform: {
            position: {
              x:
                p.x +
                (travel / 2) *
                  (mean(h + c, (dh + dc) * travel, false) +
                    mean(h - c, (dh - dc) * travel, false)),
              y: p.y + travel * mean(c, dc * travel, false),
              z:
                p.z +
                (travel / 2) *
                  (mean(h + c, (dh + dc) * travel, true) +
                    mean(h - c, (dh - dc) * travel, true)),
            },
            rotation,
          },
          velocity: V.scale(forward, velocity),
          acceleration: V.add(
            V.scale(forward, accel),
            V.add(V.scale(side, lateral), V.scale(up, velocity ** 2 * dc)),
          ),
          angularVelocity: V.add(
            { x: 0, y: dh * velocity, z: 0 },
            V.add(
              V.scale(
                side,
                -velocity * (dc + ((endTrim - initialTrim) * deg) / length),
              ),
              V.scale(rollAxis, -bankRate),
            ),
          ),
        },
      };
      if (barrel > 0) {
        const sweep = twist * travel;
        const radial = V.add(
          V.scale(side, Math.sin(sweep)),
          V.scale(up, Math.cos(sweep)),
        );
        const tangent = V.add(
          V.scale(side, Math.cos(sweep)),
          V.scale(up, -Math.sin(sweep)),
        );
        const direction = V.add(
          V.scale(forward, axial),
          V.scale(tangent, circular),
        );
        result.frame.transform.position = V.add(
          p,
          V.add(
            V.scale(forward, axial * travel),
            V.scale(V.subtract(radial, up), barrel),
          ),
        );
        result.frame.velocity = V.scale(direction, velocity);
        result.frame.acceleration = V.scale(
          radial,
          -barrel * (twist * velocity) ** 2,
        );
        result.climb = Math.asin(direction.y) / deg;
        result.load =
          V.length(
            V.add(result.frame.acceleration, { x: 0, y: gravity, z: 0 }),
          ) / gravity;
      }
      return result;
    }
    const end = time + duration;
    const firstState = read(t);
    const last = read(end);
    if (props.load !== undefined) {
      let peak = Math.max(firstState.load, last.load);
      if (barrel > 0 && Math.abs(roll) >= 180) {
        // Radial acceleration reverses its vertical component at half a turn.
        const radial = barrel * (twist * v) ** 2 / gravity;
        peak = Math.max(peak, Math.sqrt(1 + radial ** 2 + 2 * radial * Math.cos(c)));
      } else if (dh === 0 && dc !== 0 && Math.abs(2 * accel) <= gravity) {
        // Signed normal load is cos(b) + dc * (v² + 2 a s) / g.
        // At each repeated stationary angle its values form an arithmetic
        // progression, so only its first and last occurrences can dominate.
        const root = Math.asin(2 * accel / gravity);
        const period = 2 * Math.PI;
        for (const base of [root, Math.PI - root]) {
          const first = Math.ceil((Math.min(c, pitch) - base) / period);
          const final = Math.floor((Math.max(c, pitch) - base) / period);
          if (first > final) continue;
          for (const cycle of [first, final]) {
            const travel = (base + period * cycle - c) / dc;
            const normal = Math.cos(base) + dc * (v ** 2 + 2 * accel * travel) / gravity;
            peak = Math.max(peak, Math.abs(normal));
          }
        }
      }
      if (peak > props.load) {
        failure = refuseKernel("load", axis, peak, "Slow down or widen the manoeuvre.");
        return;
      }
    }
    for (const point of [firstState, last]) {
      if (props.bank !== undefined && Math.abs(point.bank) > props.bank)
        failure = refuseKernel(
          "bank",
          axis,
          Math.abs(point.bank),
          "Widen the turn.",
        );
    }
    const rollRate = (Math.abs(roll) * Math.max(speed, target)) / length;
    if (props.roll !== undefined && rollRate > props.roll)
      failure = refuseKernel("roll", axis, rollRate, "Lengthen the roll.");
    phases.push({ end, read });
    position = last.frame.transform.position;
    time = end;
    heading += yaw;
    climb = pitch;
    distance += length;
    speed = target;
    trim = endTrim;
  }
  const mark = (label: string) => instants.push({ label, time });
  for (const [i, leg] of props.legs.entries()) {
    axis = `legs[${i}]`;
    const start = time;
    mark(`leg${i + 1}Start`);
    switch (leg.type) {
      case "climb":
        phase(leg.length, leg.speed, leg.angle * deg);
        break;
      case "turn": {
        const pitch = (leg.climb ?? 0) * deg;
        phase(
          (Math.abs(leg.angle) * deg * leg.radius) /
            mean(climb, pitch - climb, true),
          leg.speed,
          pitch,
          leg.angle * deg,
        );
        break;
      }
      case "loop":
        phase(
          Math.abs(leg.angle) * deg * leg.radius,
          leg.speed,
          climb + leg.angle * deg,
        );
        break;
      case "roll":
        phase(leg.length, speed, climb, 0, leg.angle, trim, leg.barrel);
        break;
      case "takeoff": {
        phase(
          (leg.rotate ** 2 - speed ** 2) / (2 * props.acceleration),
          leg.rotate,
          0,
        );
        mark("rotate");
        phase(leg.rotate * leg.duration, leg.rotate, 0, 0, 0, leg.pitch);
        mark("liftoff");
        phase(
          leg.height / mean(0, leg.climb * deg, false),
          leg.speed,
          leg.climb * deg,
        );
        break;
      }
      case "flare": {
        const approach = -leg.descent * deg;
        const height = position.y - leg.ground;
        const radius = leg.height / (2 * Math.sin(approach / 2) ** 2);
        const touchAngle =
          height >= leg.height
            ? 0
            : -Math.acos(
                Math.min(1, Math.cos(approach) + Math.max(0, height) / radius),
              );
        const sink = -leg.touchdown * Math.sin(touchAngle);
        if (height < 0 || sink > leg.sink)
          return refuseKernel(
            "sink",
            axis + ".sink",
            sink,
            "Begin the flare higher.",
            { maximum: leg.sink, unit: "m/s" },
          );
        if (height > leg.height)
          phase(
            (height - leg.height) / -mean(climb, approach - climb, false),
            speed,
            approach,
          );
        mark("flare");
        phase(
          height === 0
            ? 0
            : Math.min(height, leg.height) /
              -mean(climb, touchAngle - climb, false),
          leg.touchdown,
          touchAngle,
          0,
          0,
          leg.pitch - touchAngle / deg,
        );
        mark("touchdown");
        climb = 0;
        trim = leg.pitch;
        phase(
          (leg.touchdown ** 2 - leg.speed ** 2) / (2 * props.deceleration),
          leg.speed,
          0,
        );
        break;
      }
    }
    if (failure) return failure;
    legs.push({ start, end: time });
  }
  if (!phases.length)
    return refuseKernel("legs", "legs", 0, "Give a manoeuvre with positive duration.");
  const endTime: number = time;
  const lastPhase: number = phases.length - 1;
  const phaseAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      phases.length,
      (index: number): number => phases[index]!.end,
    );
  const state = (t: number): Flight.IState => {
    const phase = phases[Math.min(lastPhase, phaseAt(t))]!;
    const sample = phase.read(t);
    if (t < startTime || t > endTime) {
      sample.speed = 0;
      sample.frame.velocity = { x: 0, y: 0, z: 0 };
      sample.frame.acceleration = { x: 0, y: 0, z: 0 };
      sample.frame.angularVelocity = { x: 0, y: 0, z: 0 };
    }
    return sample;
  };
  return {
    success: true,
    value: {
      start: startTime,
      end: endTime,
      length: distance,
      legs,
      instants,
      state,
      at: (t) => state(t).frame,
    },
  };
}

/** Integral mean of a sinusoid between two angles, including a straight leg. */
function mean(angle: number, change: number, cosine: boolean): number {
  const half = change / 2;
  return (
    (cosine ? Math.cos(angle + half) : Math.sin(angle + half)) *
    (half === 0 ? 1 : Math.sin(half) / half)
  );
}
