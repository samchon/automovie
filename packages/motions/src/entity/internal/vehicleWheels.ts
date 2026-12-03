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
  /** Read rest frames in the entity sheet's bone order. */
  export function restFrames<Link extends string>(
    entity: IAutoMovieEntity<Link>,
  ): readonly IAutoMovieTransform[] {
    const rig = AutoMovieEngineKinematics.prepareArticulatedRig(entity.rig);
    const frames = rig.demand().read();
    return entity.rig.bones.map(({ bone }) => frames[rig.bones.indexOf(bone)]!);
  }

  /* The prepared wheels. */
  export interface IPrepared<Link extends string> {
    /* The vehicle's link frames at rest, in the root frame, in the rig's order. */
    frames: readonly (IAutoMovieTransform | undefined)[];

    /* One sample for all the wheels and the crank driven by a wheel. */
    sample(
      t: number,
      state: IAutoMovieMotionTrajectory.IState,
    ): vehicleRoll.IRollSample | undefined;

    /* Each wheel's spin value at the shared sample, in degrees. */
    spins(sample: vehicleRoll.IRollSample | undefined): ISpin<Link>[];

    /* The signed roll of the wheel named by a link. */
    roll(link: Link): vehicleRoll.IPrepared;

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
    sliding?: {
      knots: readonly number[];
      factor: (
        centre: IAutoMovieVector3,
        rolling: (state: vehicleRoll.ISample) => number,
      ) => (state: vehicleRoll.ISample) => number;
    },
  ): IPrepared<Link> {
    const frames = restFrames(entity);
    const grid: vehicleRoll.IPreparedGrid = vehicleRoll.prepareGrid(
      trajectory,
      sliding?.knots,
    );
    // Each wheel's joint, its signed roll and the path it covers.
    const rolling: IRolling<Link>[] = wheels.map(
      (wheel: IAutoMovieVehicle.IWheel<Link>): IRolling<Link> => {
        const at: number = entity.rig.bones.findIndex(
          (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
            bone.bone === wheel.spin,
        );
        const centre = frames[at]!.translation;
        const rolling = prepareFactor(rear, centre);
        const along = sliding?.factor(centre, rolling) ?? rolling;
        return {
          spin: wheel.spin,
          radius: wheel.radius,
          travel: prepareTravel(entity.rig.bones[at]!.joint),
          roll: vehicleRoll.prepare(grid, along, true),
          covered: vehicleRoll.prepare(grid, along, false),
        };
      },
    );
    // The wheel a link names is found once, where a reader is prepared.
    function roll(link: Link): vehicleRoll.IPrepared {
      return rolling.find(
        (each: IRolling<Link>): boolean => each.spin === link,
      )!.roll;
    }
    return {
      frames,
      sample: (
        t: number,
        state: IAutoMovieMotionTrajectory.IState,
      ): vehicleRoll.IRollSample | undefined =>
        rolling.length === 0 ? undefined : grid.sample(t, state),
      spins: (sample: vehicleRoll.IRollSample | undefined): ISpin<Link>[] => {
        if (sample === undefined) return [];
        return rolling.map(
          (each: IRolling<Link>): ISpin<Link> => ({
            link: each.spin,
            degrees: each.travel(
              (each.roll.atSample(sample) / each.radius) * DEGREES,
            ),
          }),
        );
      },
      roll,
      // A cycle's turns never decrease, so it counts the path covered: on a
      // trajectory that never reverses its phase is the spin's own.
      cycles: rolling.map(
        (each: IRolling<Link>): IAutoMovieMotionCycle => {
          const roll: vehicleRoll.IPrepared = each.covered;
          const circumference: number = 2 * Math.PI * each.radius;
          return AutoMovieEngineMotionCycle.prepareFromTurns({
            name: `spin:${each.spin}`,
            turns: (t: number): number => roll.at(t) / circumference,
            period: (t: number): number => {
              const speed: number = roll.rate(t);
              return speed === 0 ? Infinity : circumference / speed;
            },
            when: (turns: number): number => roll.when(turns * circumference),
          });
        },
      ),
    };
  }

  /*
   * Prepare a one-degree-of-freedom joint's value for an unwrapped angle: a
   * continuous joint takes it as it is; a revolute joint whose range spans a
   * whole turn, as an affordance-lowered road wheel's does, takes it wrapped
   * into that turn from its lower bound.
   */
  export function prepareTravel(
    joint: IAutoMovieJoint,
  ): (degrees: number) => number {
    if (joint.type !== "revolute") return (degrees: number): number => degrees;
    const { min, max } = joint.limit;
    if (max - min < 360) return (degrees: number): number => degrees;
    return (degrees: number): number => {
      const wrapped: number = (((degrees - min) % 360) + 360) % 360;
      return min + wrapped;
    };
  }

  /*
   * Prepare a body point's path length per metre of the trajectory point's.
   */
  export function prepareFactor(
    rear: number,
    point: IAutoMovieVector3,
  ): (state: vehicleRoll.ISample) => number {
    const rate: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareRate> =
      AutoMovieEngineMotionVehicle.prepareRate({ rear, position: point });
    return (state: vehicleRoll.ISample): number => {
      const curvature: number = state.reverse
        ? -state.curvature
        : state.curvature;
      const ratio: number = curvature === 0 ? 1 : rate(curvature);
      if (ratio === 1) return 1;
      const angle: number = Math.atan(state.grade);
      const cosine: number = Math.cos(angle);
      const sine: number = Math.sin(angle);
      return Math.sqrt(ratio * ratio * cosine * cosine + sine * sine);
    };
  }
}

/*
 * A wheel's spin link and radius, its joint value for a roll, its signed roll
 * and the path it covers.
 */
interface IRolling<Link extends string> {
  spin: Link;
  radius: number;
  travel: (degrees: number) => number;
  roll: vehicleRoll.IPrepared;
  covered: vehicleRoll.IPrepared;
}

/* One measured wheel spin in the articulated rig. */
interface ISpin<Link extends string> {
  link: Link;
  degrees: number;
}

/*
 * Degrees per radian.
 */
const DEGREES: number = 180 / Math.PI;
