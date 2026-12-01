import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionVehicle,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionCycle,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { vehicleRoll } from "./vehicleRoll";

/*
 * The road wheels of a vehicle on a trajectory: each wheel's signed roll along its
 * own path, its spin joint's value and its published spin cycle.
 *
 * Every point of the body turns about one centre on the rear (or driven)
 * axle's line, so a wheel's path length per metre of the trajectory point's is the
 * engine's `AutoMovieEngineMotionVehicle.rate` at the chassis's curvature, the
 * trajectory's curvature flipped on a reversed stretch because the chassis then
 * faces against its travel. On a grade the wheel climbs with the trajectory point,
 * so only the horizontal part scales: `hypot(rate cos θ, sin θ)` with `θ` the
 * grade's angle. Spin is the roll over the radius (`θ = s / r`), in degrees.
 */
export namespace vehicleWheels {
  /* The prepared wheels. */
  export interface IPrepared<Link extends string> {
    /* The vehicle's link frames at rest, in the root frame, in the rig's order. */
    frames: readonly (IAutoMovieTransform | undefined)[];

    /* Each wheel's spin value at a film second, degrees, by spin link. */
    spins(seconds: number): Partial<Record<Link, number>>;

    /* A wheel's signed roll at a film second, metres. */
    roll(link: Link, seconds: number): number;

    /* A wheel's roll rate at a film second, metres per second. */
    rate(link: Link, seconds: number): number;

    /* One spin cycle per wheel, named `spin:<link>`. */
    cycles: IAutoMovieMotionCycle[];
  }

  /*
   * Prepare a vehicle's wheels.
   *
   * @param entity The vehicle's entity.
   * @param wheels The wheels.
   * @param rear The root's distance ahead of the rear axle, metres.
   * @param trajectory The planned trajectory.
   */
  export function prepare<Link extends string>(
    entity: IAutoMovieEntity<Link>,
    wheels: readonly IAutoMovieVehicle.IWheel<Link>[],
    rear: number,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IPrepared<Link> {
    const frames: readonly (IAutoMovieTransform | undefined)[] =
      AutoMovieEngineKinematics.prepareArticulatedRig(entity.rig).read();
    const grid: vehicleRoll.IPreparedGrid = vehicleRoll.prepareGrid(trajectory);
    // Each wheel's joint, its signed roll and the path it covers.
    const rolling: IRolling[] = wheels.map(
      (wheel: IAutoMovieVehicle.IWheel<Link>): IRolling => {
        const at: number = entity.rig.bones.findIndex(
          (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
            bone.bone === wheel.spin,
        );
        const centre: IAutoMovieVector3 = frames[at]!.translation;
        const along: (state: vehicleRoll.ISample) => number = (
          state: vehicleRoll.ISample,
        ): number => factor(state, rear, centre);
        return {
          joint: entity.rig.bones[at]!.joint,
          roll: vehicleRoll.prepare(grid, along, true),
          covered: vehicleRoll.prepare(grid, along, false),
        };
      },
    );
    function of(link: Link): vehicleRoll.IPrepared {
      return rolling[
        wheels.findIndex(
          (wheel: IAutoMovieVehicle.IWheel<Link>): boolean =>
            wheel.spin === link,
        )
      ]!.roll;
    }
    return {
      frames,
      spins: (seconds: number): Partial<Record<Link, number>> => {
        const spins: Partial<Record<Link, number>> = {};
        wheels.forEach(
          (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): void => {
            spins[wheel.spin] = travel(
              rolling[i]!.joint,
              (rolling[i]!.roll.at(seconds) / wheel.radius) * DEGREES,
            );
          },
        );
        return spins;
      },
      roll: (link: Link, seconds: number): number =>
        of(link).at(seconds),
      rate: (link: Link, seconds: number): number =>
        of(link).rate(seconds),
      // A cycle's turns never decrease, so it counts the path covered: on a
      // trajectory that never reverses its phase is the spin's own.
      cycles: wheels.map(
        (
          wheel: IAutoMovieVehicle.IWheel<Link>,
          i: number,
        ): IAutoMovieMotionCycle => {
          const roll: vehicleRoll.IPrepared = rolling[i]!.covered;
          const circumference: number = 2 * Math.PI * wheel.radius;
          return AutoMovieEngineMotionCycle.fromTurns({
            name: `spin:${wheel.spin}`,
            turns: (seconds: number): number =>
              roll.at(seconds) / circumference,
            period: (seconds: number): number => {
              const speed: number = roll.rate(seconds);
              return speed === 0 ? Infinity : circumference / speed;
            },
            when: (turns: number): number => roll.when(turns * circumference),
          });
        },
      ),
    };
  }

  /*
   * A one-degree-of-freedom joint's value for an unwrapped angle: a
   * continuous joint takes it as it is; a revolute joint whose range spans a
   * whole turn, as an affordance-lowered road wheel's does, takes it wrapped
   * into that turn from its lower bound.
   */
  export function travel(joint: IAutoMovieJoint, degrees: number): number {
    if (joint.type !== "revolute") return degrees;
    const { min, max } = joint.limit;
    if (max - min < 360) return degrees;
    const wrapped: number = (((degrees - min) % 360) + 360) % 360;
    return min + wrapped;
  }

  /*
   * A body point's path length per metre of the trajectory point's.
   */
  export function factor(
    state: vehicleRoll.ISample,
    rear: number,
    point: IAutoMovieVector3,
  ): number {
    const curvature: number = state.reverse
      ? -state.curvature
      : state.curvature;
    const ratio: number =
      curvature === 0
        ? 1
        : AutoMovieEngineMotionVehicle.rate({
            rear,
            curvature,
            position: point,
          });
    if (ratio === 1) return 1;
    const angle: number = Math.atan(state.grade);
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return Math.sqrt(ratio * ratio * cosine * cosine + sine * sine);
  }
}

/*
 * A wheel's joint, its signed roll and the path it covers.
 */
interface IRolling {
  joint: IAutoMovieJoint;
  roll: vehicleRoll.IPrepared;
  covered: vehicleRoll.IPrepared;
}

/*
 * Degrees per radian.
 */
const DEGREES: number = 180 / Math.PI;
