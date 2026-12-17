import { AutoMovieCoreMotionCycle } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import {
  prepareVehicleRollGrid,
  prepareVehicleWheelRoll,
  type IPreparedVehicleRoll,
  type IPreparedVehicleRollDistance,
  type IPreparedVehicleRollGrid,
  type IPreparedVehicleWheelRolls,
  type IVehicleRollGridInput,
  type IVehicleRollSample,
} from "../vehicleRoll";
import type { IPreparedVehicleWheels } from "./IPreparedVehicleWheels";
import type { ISpin } from "./ISpin";
import { prepareVehicleWheelFactor } from "./prepareVehicleWheelFactor";
import { prepareVehicleWheelTravel } from "./prepareVehicleWheelTravel";
import { DEGREES } from "./prepareVehicleWheels-operations/DEGREES";
import type { IRolling } from "./prepareVehicleWheels-operations/IRolling";
import { readVehicleWheelRestFrames } from "./readVehicleWheelRestFrames";

/**
 * Prepare a vehicle's wheels.
 *
 * @param entity The vehicle's entity.
 * @param wheels The wheels.
 * @param rear The root's distance ahead of the rear axle, metres.
 * @param trajectory The planned trajectory.
 * @param sliding Optional slip corrections for each contact.
 * @param demand Required rest frames, or the same rig's previously resolved axle frames.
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
  demand: "spin" | "axles" | IPreparedVehicleWheels<Link>["frames"] = "spin",
): IPreparedVehicleWheels<Link> {
  const grid: IPreparedVehicleRollGrid = prepareVehicleRollGrid(
    trajectory,
    sliding?.knots,
    sliding === undefined ? "rolling" : "general",
  );
  const frames: IPreparedVehicleWheels<Link>["frames"] =
    demand === "spin" || demand === "axles"
      ? readVehicleWheelRestFrames(
          entity,
          grid.straight && demand === "spin"
            ? []
            : wheels.map(({ spin }) => spin),
        )
      : demand;
  const places: Map<Link, number> = new Map();
  for (const [index, { bone }] of entity.rig.bones.entries())
    places.set(bone, index);
  const shared: IPreparedVehicleWheelRolls | undefined = grid.straight && wheels.length > 0
    ? prepareVehicleWheelRoll(grid, (): number => 1)
    : undefined;
  function tracks(centre: IAutoMovieVector3): IPreparedVehicleWheelRolls {
    const factor: (state: IVehicleRollGridInput) => number = prepareVehicleWheelFactor(
      rear,
      centre,
    );
    return prepareVehicleWheelRoll(
      grid,
      sliding?.factor(centre, factor) ?? factor,
    );
  }
  // Each wheel's joint, its signed roll and the path it covers.
  const rolling: IRolling<Link>[] = wheels.map(
    (wheel: IAutoMovieVehicle.IWheel<Link>): IRolling<Link> => {
      const at: number = places.get(wheel.spin)!;
      return {
        spin: wheel.spin,
        radius: wheel.radius,
        travel: prepareVehicleWheelTravel(entity.rig.bones[at]!.joint),
        ...(shared ?? tracks(frames[at]!.translation)),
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
    straight: grid.straight,
    frames,
    sample: (
      t: number,
      state: IAutoMovieMotionTrajectory.IState,
    ): IVehicleRollSample | undefined =>
      rolling.length === 0 ? undefined : grid.sample(t, state),
    spins: (
      sample: IVehicleRollSample | undefined,
      driven?: Link,
    ): ISpin<Link>[] => {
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
        return AutoMovieCoreMotionCycle.prepareFromTurns({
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
