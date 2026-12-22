import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IAerialClock } from "./IAerialClock";
import { aerialMassHistory } from "./aerialMassHistory";
import type { aerialPosture } from "./aerialPosture";
import { prepareAerialTurn } from "./prepareAerialTurn";
import { readAerialTurn } from "./readAerialTurn";

interface IProps {
  readonly clock: IAerialClock;
  readonly course: (elapsed: number) => IAutoMovieProjectileState;
  readonly rig: IRig;
  readonly action: string;
  readonly entered: readonly IAutoMovieJointPose[];
  /** The joints that change in the air; none when absent. */
  readonly posture?: NonNullable<ReturnType<typeof aerialPosture>>;
  /** Whether the keys author the attitude, which the air holds. */
  readonly authored: boolean;
  readonly release: number;
  readonly touch: number;
}

/** A body in the air at one film second. */
interface IFlown {
  readonly root: Frame;
  readonly velocity: Vector;
  readonly angularVelocity: Vector;
}

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Carry the root of a body in the air by its mass centre.
 *
 * The centre flies the course between its own places at release and touchdown,
 * and the root hangs from it, so limbs that move leave the parabola alone. The
 * body has one angular momentum. Without a turn that is the one with which it
 * comes back to the attitude it left in: limbs that swing turn the trunk
 * against them and give the turn back. A body that its support left turning
 * keeps the momentum of that turn. A body that keeps one shape and does not turn
 * is rigid, so its root flies the course itself.
 */
export function prepareAerialCarriage({
  clock, course, rig, action, entered, posture, authored, release, touch,
}: IProps): Result<{
  /** Film seconds between which the attitude is one smooth curve. */
  readonly times: readonly number[];
  at(time: number, left: boolean): IFlown;
  /** The mass centre from the root, in the root's axes; the root itself for a rigid body. */
  centre(time: number): Vector;
}, Finding, null> {
  const { entry: { rotation: entry }, seconds, turns, spin } = clock;
  const elapsed = (time: number): number => time <= release ? 0 : time >= touch ? seconds : time - release;
  const turning: boolean = !!turns && (turns.somersaults !== 0 || turns.twists !== 0);
  if (!posture && !turning && !spin)
    return { success: true, value: { times: [], centre: () => ZERO, at(time) {
      const { position, velocity } = course(elapsed(time));
      return { root: { position, rotation: entry }, velocity, angularVelocity: ZERO };
    } } };
  const history = aerialMassHistory(rig, entered, posture ?? null, touch);
  if (!history)
    return motionFailure("motion.aerial", "reference", action, "a body of measured segments",
      "A turn or a shape that changes in the air needs the posed segment mass and inertia.");
  const centre = (time: number): Vector => history(time).centre;

  if (posture && authored) {
    const attitude = (time: number, left: boolean): { rotation: Rotation; spin: Vector } => {
      const { frame, angularVelocity } = posture.read(time, left);
      return { rotation: frame?.rotation ?? entry, spin: angularVelocity ?? ZERO };
    };
    const initial: Vector = Q.rotateVector(attitude(release, false).rotation, history(release).centre);
    const final: Vector = Q.rotateVector(attitude(touch, true).rotation, history(touch).centre);
    const drift: Vector = V.scale(V.subtract(final, initial), 1 / (touch - release));
    return { success: true, value: { times: posture.times, centre, at(time, left) {
      const { position, velocity } = course(elapsed(time));
      const body = history(time);
      const { rotation, spin } = attitude(time, left);
      const arm: Vector = Q.rotateVector(rotation, body.centre);
      return {
        root: { rotation, position: V.add(position,
          V.subtract(V.addScaled(initial, drift, time - release), arm)) },
        velocity: V.subtract(V.add(velocity, drift),
          V.add(V.cross(spin, arm), Q.rotateVector(rotation, body.velocity))),
        angularVelocity: spin,
      };
    } } };
  }

  if (spin) {
    // The course is that of an upright body, whose root hangs from the same mass centre.
    const upright: Vector = Q.rotateVector(clock.exit.rotation, centre(release));
    const records = Momentum.prepareFreeFlightSpin({ knots: posture?.times ?? [release, touch], shape: history,
      spin: Q.rotateVector(Q.inverse(entry), spin) });
    if (!records)
      return motionFailure("motion.aerial", "infeasible", action, "a turn that carries the momentum of the release",
        "The attitude in the air could not be integrated from the turning speed at release.", ["props", "launch"]);
    const from: Vector = Q.rotateVector(entry, records[0]!.centre);
    const last = records[records.length - 1]!;
    // The centre flies the course itself, so nothing is spread over the flight.
    const free = readAerialTurn(records, entry, V.subtract(from, Q.rotateVector(Q.multiply(entry, last.q), last.centre)));
    const shift: Vector = V.subtract(upright, from);
    return { success: true, value: { times: free.times, centre, at(time) {
      const { position, velocity } = course(elapsed(time));
      const { rotation, offset, velocity: moving, angularVelocity } = free.at(time);
      return { root: { position: V.add(position, V.add(shift, offset)), rotation },
        velocity: V.add(velocity, moving), angularVelocity };
    } } };
  }

  // The course ends where an upright body would hang. What takes a turned body takes it elsewhere.
  const taken: Vector = clock.rest?.touch.position ?? clock.exit.position;
  const turn = prepareAerialTurn(history, turning ? turns! : { arrival: entry }, entry,
    posture?.times ?? [release, touch], V.subtract(taken, course(seconds).position));
  if (!turn)
    return motionFailure("motion.aerial", "infeasible", action, "one angular momentum that gives the turn",
      "No constant angular momentum was found that takes the body through this turn in its declared shape.",
      ["props", "turns"]);
  return { success: true, value: { times: turn.times, centre, at(time) {
    const { position, velocity } = course(elapsed(time));
    const { rotation, offset, velocity: moving, angularVelocity } = turn.at(time);
    return { root: { position: V.add(position, offset), rotation }, velocity: V.add(velocity, moving), angularVelocity };
  } } };
}
