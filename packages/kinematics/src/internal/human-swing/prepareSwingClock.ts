import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple as Triple,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsApparatusOperations as Apparatus } from "@automovie/physics";

import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { aerialMassHistory } from "../human-aerial/aerialMassHistory";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { ISwingClock } from "./ISwingClock";

const DOWN: Vector = { x: 0, y: -1, z: 0 };

/**
 * Measure the free swing of a hanging body from the shape it enters in.
 *
 * The hands fix a level axis, so the body is a compound pendulum: it swings as a
 * point does on a line of `length = I / (m l)`, with the inertia `I` about the
 * axis and the distance `l` of the mass centre from it. The entered state, or
 * the turning point of a draw, then fixes every later instant.
 */
export function prepareSwingClock({ part: { props }, performer, entry, joints, rig, station, spin }: {
  readonly part: Extract<IHumanAction.Part, { type: "swing" }>;
  readonly performer: string;
  /** The root and the joints as the action opens. */
  readonly entry: Frame;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly rig: IRig;
  readonly station: (entity: string, site?: string) => Frame | undefined;
  /** The angular velocity that an earlier swing hands on; at rest when absent. */
  readonly spin?: Vector;
}): IAutoMovieResult<ISwingClock, Registry.IRelative<string>, null> {
  const { amplitude, draw } = props;
  const fail = (field: string, kind: string, expected: string, reason: string) =>
    motionFailure("motion.swing", kind, performer, expected, reason, ["props", field]);
  if (props.keys?.length)
    return fail("keys", "service", "a body that keeps the shape it enters in",
      "A shape that changes under the hands needs the swing and the arms solved together.");
  if (typeof amplitude === "number" ? !(amplitude > 0 && amplitude < 180) : draw !== undefined)
    return fail("amplitude", "parameter", "an angle between 0 and 180 degrees",
      draw ? "A draw goes to a turning point, which only an angle names." : `The angle is ${amplitude} degrees.`);

  const { skeleton, resolve, segments } = rig;
  const body = aerialMassHistory(rig, joints, null, 0)?.(0);
  if (!skeleton || !resolve || !segments || !body)
    return fail("amplitude", "reference", "the measured segments of the body", "The swing has no mass to turn.");
  const bones = resolve({ skeleton: skeleton.id, root: null, joints: [...joints] });
  const left: Frame | undefined = rigSite(rig, bones, "gripLeft");
  const right: Frame | undefined = rigSite(rig, bones, "gripRight");
  if (!left || !right)
    return fail("holds", "reference", "two measured grips", "The hands have no place on the axis.");
  const world = Rigid.preparePoint(entry);
  const span: Vector = V.subtract(world(right.position), world(left.position));

  // The body's own lateral axis, by which it swings forward, is level in every hang.
  const lateral: Vector = { ...Q.rotateVector(entry.rotation, { x: -1, y: 0, z: 0 }), y: 0 };
  let across: Vector = lateral;
  let pivot: Vector = V.addScaled(world(left.position), span, 1 / 2);
  if (props.pivot) {
    const resolved = resolveFrame({ id: performer, root: entry, bones, frames: [] }, props.pivot, (id, site) => {
      const frame: Frame | undefined = station(id, site);
      return frame ? { success: true, value: frame }
        : motionFailure("motion.swing", "reference", id, "a stationary frame", "The point the body turns about is unavailable.");
    }, new Map([[performer, rig]]));
    if (!resolved.success) return { success: false, value: null, errors: resolved.errors.map((error) =>
      motionFailure(error.producer, error.kind, performer, error.expected, error.reason,
        ["props", "pivot", ...error.segments]).errors[0]!) };
    pivot = resolved.value.position;
  } else if (Math.hypot(span.x, span.z) > Tolerance.FILM_SITE) {
    if (Math.abs(span.y) > Tolerance.FILM_SITE)
      return fail("holds", "service", "two grips at one height",
        `The hands hold ${Math.abs(span.y).toFixed(3)} m apart in height, and a body turns freely about a level line only.`);
    across = { ...span, y: 0 };
  }
  if (!(V.length(across) > 0))
    return fail("holds", "support", "a body that faces a way", "The body lies on its side, so forward has no meaning.");
  const axis: Vector = V.scale(V.normalize(across), V.dot(across, lateral) < 0 ? -1 : 1);

  const offset: Vector = V.subtract(world(body.centre), pivot);
  const arm: Vector = V.addScaled(offset, axis, -V.dot(offset, axis));
  const distance: number = V.length(arm);
  const own: Vector = Q.rotateVector(Q.inverse(entry.rotation), axis);
  const column = (unit: Vector): Triple => triple(body.solve(unit));
  // The sample solves for the spin of a momentum. Its columns are the inverse inertia.
  const momentum: Triple | null = Solid.solve3(
    column({ x: 1, y: 0, z: 0 }), column({ x: 0, y: 1, z: 0 }), column({ x: 0, y: 0, z: 1 }), triple(own));
  const mass: number = segments.segments.reduce((sum, segment) => sum + segment.mass, 0);
  if (!momentum || !(distance > 0 && mass > 0))
    return fail("holds", "support", "a mass centre off the axis", "The body balances on the axis, so its weight does not swing it.");
  const inertia: number = V.dot(own, { x: momentum[0], y: momentum[1], z: momentum[2] }) + mass * distance * distance;
  const length: number = inertia / (mass * distance);
  const bearing: number = Math.atan2(V.dot(arm, V.cross(axis, DOWN)), V.dot(arm, DOWN));
  const rate: number = spin ? V.dot(spin, axis) : 0;

  const wanted: number | undefined = typeof amplitude === "number" ? amplitude * Q.DEG2RAD : undefined;
  const free = draw && wanted !== undefined
    ? { angle: draw === "forward" ? wanted : -wanted, rate: 0 } : { angle: bearing, rate };
  const pendulum = Apparatus.preparePendulum({ length, ...free });
  if (!pendulum || (pendulum.amplitude === null) !== (amplitude === "giant")) {
    const needed: number = 2 * Math.sqrt(Gravity.STANDARD / length) * Math.abs(Math.cos(free.angle / 2));
    return fail("amplitude", "range", amplitude === "giant" ? "the speed that goes over the top" : "a swing that turns back",
      `The body enters turning at ${Math.abs(free.rate).toFixed(3)} rad/s, and ${needed.toFixed(3)} rad/s just reaches the top.`);
  }
  if (wanted !== undefined && !(Math.abs(pendulum.amplitude! - wanted) <= Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD))
    return fail("amplitude", "support", "a body entered with the energy of its swing",
      `The entered body swings to ${(pendulum.amplitude! / Q.DEG2RAD).toFixed(1)} degrees. Draw it to ${amplitude} degrees first.`);
  return { success: true, value: {
    entry, joints, pivot, axis, bearing, rate, centre: body.centre, length, free, drawn: draw !== undefined,
    seconds: pendulum.period,
  } };
}

function triple({ x, y, z }: Vector): Triple {
  return [x, y, z];
}
