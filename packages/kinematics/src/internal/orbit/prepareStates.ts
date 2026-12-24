import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseStates as Course,
  IAutoMovieMotionFrameSample,
} from "@automovie/interface";

import { prepareDescent } from "../movement/prepareDescent";
import { prepareMove } from "../movement/prepareMove";
import { sampleMove } from "../movement/sampleMove";
import { orbitDock } from "./orbitDock";
import { orbitLand } from "./orbitLand";
import { zero } from "./zero";

/** Select a law only when all authored constraints belong to it. */
export function prepareStates(course: Course) {
  const { states, pull, limits = {}, start: offset = 0 } = course;
  if (
    pull?.type === "uniform" &&
    states.some(({ pitch }) => pitch !== undefined)
  )
    return prepareDescent(course);
  const [first, second, last] = states;
  if (!first || !second || first.time === undefined || first.approach ||
      states.some(({ heading, pitch, position, rotation, velocity }) =>
        heading !== undefined || pitch !== undefined || !Number.isFinite(V.length(position)) ||
        (velocity && !Number.isFinite(V.length(velocity))) ||
        (rotation && !(Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) <= 4 * Number.EPSILON))) ||
      !Object.values(limits).every((value) => value === undefined || Number.isFinite(value))) return null;
  const start = offset + first.time;
  if (!Number.isFinite(start)) return null;
  const { rate, acceleration, jerk, minimum, maximum, tilt } = limits;
  if (!pull) {
    if (states.length !== 2 || first.velocity || second.velocity || second.time !== undefined || second.approach ||
        !first.rotation || !second.rotation || V.distance(first.position, second.position) !== 0 ||
        minimum !== undefined || maximum !== undefined || tilt !== undefined ||
        rate === undefined || acceleration === undefined || jerk === undefined) return null;
    const from = Q.copy(first.rotation);
    const position = V.copy(first.position);
    const turn = Rotation.rotationVectorLog(
      Q.multiply(second.rotation, Q.inverse(from)),
    );
    const angle = V.length(turn);
    const move = prepareMove(
      {
        type: "jerk-limited",
        start,
        from: 0,
        to: angle / Q.DEG2RAD,
        rate,
        acceleration,
        jerk,
      },
      0,
    );
    if (!move) return null;
    const axis = angle === 0 ? { x: 0, y: 1, z: 0 } : V.scale(turn, 1 / angle);
    const rotate = Q.prepareAxisAngle(axis);
    return {
      start,
      end: move.end,
      instants: [
        { label: "slewStart", time: start },
        { label: "slewEnd", time: move.end },
      ],
      at(time: number): IAutoMovieMotionFrameSample {
        const sample = sampleMove(move, time);
        return {
          transform: {
            position: V.copy(position),
            rotation: Q.multiply(rotate(sample.value), from),
          },
          velocity: zero(),
          acceleration: zero(),
          angularVelocity: V.scale(axis, sample.rate * Q.DEG2RAD),
        };
      },
    };
  }
  if (!first.velocity || second.time === undefined || second.rotation ||
      rate !== undefined || acceleration !== undefined || jerk !== undefined) return null;
  const next = offset + second.time;
  if (!Number.isFinite(next)) return null;
  const from = { position: first.position, velocity: first.velocity };
  if (pull.type === "uniform") {
    const gravity = pull.gravity ?? Gravity.STANDARD;
    if (states.length !== 2 || first.rotation || second.approach || !second.velocity ||
        second.velocity.x !== 0 || second.velocity.z !== 0 || !(gravity > 0 &&
          Number.isFinite(gravity)) ||
        tilt === undefined) return null;
    return orbitLand({
      from,
      start,
      touchdown: next,
      pad: second.position,
      sink: -second.velocity.y,
      gravity,
      minimum: minimum ?? 0,
      maximum: maximum ?? Infinity,
      tilt,
    });
  }
  if (states.length !== 3 || !last || last.rotation || second.velocity || last.velocity ||
      last.time === undefined || !second.approach || !last.approach || last.approach.distance !== 0 ||
      minimum !== undefined || maximum !== undefined || tilt !== undefined ||
      V.distance(second.position, last.position) !== 0 ||
      V.distance(second.approach.axis, last.approach.axis) !== 0 ||
      second.approach.speed !== last.approach.speed) return null;
  const { axis, distance, speed } = second.approach;
  const end = offset + last.time;
  if (![distance, speed, end, pull.rate, V.length(axis)].every(Number.isFinite))
    return null;
  return orbitDock({
    start,
    corridorTime: next,
    end,
    rate: pull.rate,
    from,
    port: last.position,
    axis,
    corridor: distance,
    contact: speed,
    attitude: first.rotation,
  });
}
