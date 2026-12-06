import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * Four wheels share the trajectory samples in one pose while keeping their
 * signed spins and unsigned clocks on their own rolling paths.
 *
 * Scenarios:
 *
 * 1. On a graded turn, forward and reverse spins and cycle clocks match the
 *    closed form for each wheel's radius about the rear axle's turn centre.
 * 2. At partial pieces, a pose reads the root state and five quadrature
 *    states. At knots and held endpoints it reads only the root state.
 *    Repeated seeks repeat the same reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the direction, grade, wheel geometry and clock reads exercised by the sweep.
 * @evidence contracts/development/testing.md#behavioral-verification Wraps a planned trajectory's state reader in the fixture and observes poses and cycles through AutoMovieMotionVehicle.drive.
 * @evidence contracts/development/testing.md#independent-expectations Uses circular turn geometry and constant grade for the four roll ratios, with one shared five-node rule inside each partial piece.
 */
export function test_motions_entity_vehicle_wheel_sampling(): void {
  const { entity, vehicle } = vehicleEntities.car();
  const radius: number = 12;
  const rise: number = 4;
  const grade: number = rise / ((Math.PI * radius) / 2);
  const rear: number = vehicle.rear;
  const side: number = vehicle.track / 2;
  const centre: number = Math.sqrt(radius * radius - rear * rear);
  const circumference: number = 2 * Math.PI * vehicleEntities.RADIUS;

  for (const reverse of [false, true]) {
    const direction: number = reverse ? -1 : 1;
    const trajectory: IAutoMovieMotionTrajectory.IPlan =
      vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "turn", radius, angle: 90, rise, reverse }],
        cruise: 4,
        acceleration: 2,
        deceleration: 2,
        time: 3,
      });
    let reads: number = 0;
    const drive: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.CarLink> =
      AutoMovieMotionVehicle.drive({
        entity,
        vehicle,
        trajectory: {
          ...trajectory,
          at: (t: number): IAutoMovieMotionTrajectory.IState => {
            ++reads;
            return trajectory.at(t);
          },
        },
      });
    if (!drive.success) throw new Error(drive.reason);

    const wheels = ([
      ["frontLeftSpin", side, vehicle.wheelbase],
      ["frontRightSpin", -side, vehicle.wheelbase],
      ["rearLeftSpin", side, 0],
      ["rearRightSpin", -side, 0],
    ] as const).map(([link, x, ahead]) => ({
      link,
      cycle: drive.plan.cycles.find(
        (cycle: IAutoMovieMotionCycle): boolean =>
          cycle.name === "spin:" + link,
      )!,
      ratio:
        Math.hypot(Math.hypot(centre - direction * x, ahead) / radius, grade) /
        Math.hypot(1, grade),
    }));
    const start: number = trajectory.knots[0]!;
    const end: number = trajectory.end;
    const seeks: [time: number, reads: number][] = [[start - 1, 1]];
    for (let i: number = 1; i < trajectory.knots.length; ++i) {
      const from: number = trajectory.knots[i - 1]!;
      const to: number = trajectory.knots[i]!;
      seeks.push(
        [from + (to - from) * 0.125, 6],
        [from, 1],
        [from + (to - from) * 0.875, 6],
      );
    }
    seeks.push([end, 1], [end + 1, 1], seeks[1]!);
    for (const [t, expectedReads] of seeks.reverse()) {
      const label: string = (reverse ? "reverse " : "forward ") + t;
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
      reads = 0;
      const pose: IAutoMovieMotionPose<vehicleEntities.CarLink> =
        drive.plan.pose(t);
      TestValidator.equals(label + " trajectory reads", reads, expectedReads);
      for (const { link, cycle, ratio } of wheels) {
        const turns: number = (state.distance * ratio) / circumference;
        TestValidator.predicate(
          label + " signed spin " + link,
          nclose(pose.travels[link]!, direction * turns * 360, 1e-9),
        );
        TestValidator.predicate(
          label + " unsigned turns " + link,
          nclose(cycle.count(t) + cycle.phase(t), turns, 1e-12),
        );
        const period: number = cycle.period(t);
        TestValidator.predicate(
          label + " cycle period " + link,
          t >= start && t < end && state.speed > 0
            ? nclose(period, circumference / (state.speed * ratio), 1e-12)
            : period === Infinity,
        );
      }
    }
  }
}
