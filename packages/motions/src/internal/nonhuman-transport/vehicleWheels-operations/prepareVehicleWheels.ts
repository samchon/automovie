import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";
import {
  type IVehicleRollGridInput,
  type IVehicleRollSample,
  type IPreparedVehicleRollGrid,
  type IPreparedVehicleRoll,
  type IPreparedVehicleRollDistance,
  type IPreparedVehicleWheelRolls,
  prepareVehicleRollGrid,
  prepareVehicleWheelRoll,
} from "../vehicleRoll";
import type { IPreparedVehicleWheels } from "./IPreparedVehicleWheels";
import type { ISpin } from "./ISpin";
import { prepareVehicleWheelFactor } from "./prepareVehicleWheelFactor";
import { prepareVehicleWheelTravel } from "./prepareVehicleWheelTravel";
import { readVehicleWheelRestFrames } from "./readVehicleWheelRestFrames";

/**
 * Prepare a vehicle's wheels.
 *
 * @param entity The vehicle's entity.
 * @param wheels The wheels.
 * @param rear The root's distance ahead of the rear axle, metres.
 * @param trajectory The planned trajectory.
 */
export function prepareVehicleWheels<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  wheels: readonly IAutoMovieVehicle.IWheel<Link>[],
  rear: number,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  sliding?: {
    knots: readonly number[];
    factor: (
      centre: IAutoMovieVector3,
      rolling: (state: IVehicleRollGridInput) => number,
    ) => (state: IVehicleRollGridInput) => number;
  },
): IPreparedVehicleWheels<Link> {
  const frames = readVehicleWheelRestFrames(entity);
  const grid: IPreparedVehicleRollGrid = prepareVehicleRollGrid(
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
      const rolling = prepareVehicleWheelFactor(rear, centre);
      const along = sliding?.factor(centre, rolling) ?? rolling;
      return {
        spin: wheel.spin,
        radius: wheel.radius,
        travel: prepareVehicleWheelTravel(entity.rig.bones[at]!.joint),
        ...prepareVehicleWheelRoll(grid, along),
      };
    },
  );
  // The wheel a link names is found once, where a reader is prepared.
  function roll(link: Link): IPreparedVehicleRoll {
    return rolling.find(
      (each: IRolling<Link>): boolean => each.spin === link,
    )!.roll;
  }
  return {
    frames,
    sample: (
      t: number,
      state: IAutoMovieMotionTrajectory.IState,
    ): IVehicleRollSample | undefined =>
      rolling.length === 0 ? undefined : grid.sample(t, state),
    spins: (sample: IVehicleRollSample | undefined, driven?: Link): ISpin<Link>[] => {
      if (sample === undefined) return [];
      return rolling.map(
        (each: IRolling<Link>): ISpin<Link> => {
          const distance: number = each.roll.atSample(sample);
          const spin: ISpin<Link> = {
            link: each.spin,
            degrees: each.travel((distance / each.radius) * DEGREES),
          };
          if (each.spin === driven) spin.distance = distance;
          return spin;
        },
      );
    },
    roll,
    // A cycle's turns never decrease, so it counts the path covered: on a
    // trajectory that never reverses its phase is the spin's own.
    cycles: rolling.map(
      (each: IRolling<Link>): IAutoMovieMotionCycle => {
        const roll: IPreparedVehicleRollDistance = each.covered;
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

/**
 * A wheel's spin link and radius, its joint value for a roll, its signed roll
 * and the path it covers.
 */
interface IRolling<Link extends string> extends IPreparedVehicleWheelRolls {
  spin: Link;
  radius: number;
  travel: (degrees: number) => number;
}

/**
 * Degrees per radian.
 */
const DEGREES: number = 180 / Math.PI;
