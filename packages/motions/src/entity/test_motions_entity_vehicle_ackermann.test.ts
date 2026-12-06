import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * `AutoMovieMotionVehicle.drive` steers and rolls an Ackermann car by the
 * closed forms of its geometry, refuses what the car cannot follow, and keeps
 * its steering continuous through eased joins (G12).
 *
 * Scenarios:
 *
 * 1. On a straight the column and the knuckles stay at 0, and every wheel's spin
 *    is the trajectory's progress over the radius in degrees, bit for bit (`θ = s /
 *    r`).
 * 2. Through a left arc of radius `R`, the column is `ratio · atan(L / R_r)` with
 *    `R_r = sqrt(R² − rear²)`, the inner (left) knuckle `atan(L / (R_r − w/2))`
 *    and the outer `atan(L / (R_r + w/2))`.
 * 3. After the arc each wheel has rolled the trajectory's distance times its own
 *    radius about the turn centre `(R_r, −rear)` over `R`: `hypot(R_r − x, z +
 *    rear) / R`. Both roll tracks of all four wheels share each trajectory
 *    quadrature sample.
 * 4. Backing along the same arc turns the column the other way.
 * 5. An arc tighter than the lock allows is refused at its radius field, the least
 *    radius `hypot(L / tan(lock / ratio), rear)` as the feasible minimum.
 * 6. A straight joined to an arc at speed is refused at the step; with a
 *    transition easement the column moves continuously, no 1 ms change above
 *    its rate bound `ratio · L · κ' · v` in degrees times the step.
 * 7. The driver asks for the gain plus the road load `R = 0.012 g + 3e-4 v²` while
 *    moving: the accelerator presses `(a + R) / 3` of its travel, the brake
 *    `−(a + R) / 6`, each held in [0, 1]; so cruising holds the accelerator
 *    partly pressed, and both are released at rest.
 * 8. The body and the struts share one ground read per sampled pose.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the car's column, knuckles, wheels and pedals and the seven behaviours: straight, arc, roll, reverse, lock, easement and road load.
 * @evidence contracts/development/testing.md#behavioral-verification Drives real trajectories through `AutoMovieMotionVehicle.drive` and reads only the planned link values and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The Ackermann angles, each wheel's roll about the turn centre, the least radius and the road load come from the car's geometry and SAE J1263; a swapped knuckle, a slipping wheel or a stepped column fails them.
 */
export function test_motions_entity_vehicle_ackermann(): void {
  const { entity, vehicle } = vehicleEntities.car();
  const L: number = vehicleEntities.WHEELBASE;
  const w: number = vehicleEntities.TRACK;
  const r: number = vehicleEntities.RADIUS;
  const rear: number = L / 2;
  const DEG: number = 180 / Math.PI;

  // 1. A straight.
  const straight: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 20 }],
    cruise: 5,
    acceleration: 2,
    deceleration: 2,
  });
  const line: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: straight,
  });
  for (const seconds of sweep(straight)) {
    const pose: IAutoMovieMotionPose = line.pose(seconds);
    const progress: number = straight.at(seconds).progress;
    TestValidator.equals(`column straight ${seconds}`, pose.travels.column, 0);
    TestValidator.equals(
      `knuckle straight ${seconds}`,
      pose.travels.frontLeftWheel,
      0,
    );
    for (const link of ["frontLeftSpin", "rearRightSpin"] as const)
      TestValidator.equals(
        `spin is s / r at ${seconds} (${link})`,
        pose.travels[link],
        (progress / r) * DEG,
      );
  }

  // 2 and 3. A left arc from rest.
  const R: number = 12;
  const arcTrajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "turn", radius: R, angle: 90 }],
    cruise: 4,
    acceleration: 2,
    deceleration: 2,
  });
  const from: number = arcTrajectory.knots[0]!;
  const to: number = from + (arcTrajectory.knots[1]! - from) / 4;
  const abscissa: number = -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3;
  const sample: number = (from + to) / 2 + ((to - from) / 2) * abscissa;
  let reads: number = 0;
  const arc: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: {
      ...arcTrajectory,
      at: (seconds: number): IAutoMovieMotionTrajectory.IState => {
        if (seconds === sample) ++reads;
        return arcTrajectory.at(seconds);
      },
    },
  });
  TestValidator.equals("one trajectory sample across wheel rolls", reads, 1);
  const Rr: number = Math.sqrt(R * R - rear * rear);
  const middle: number = arcTrajectory.end / 2;
  const turning: IAutoMovieMotionPose = arc.pose(middle);
  TestValidator.predicate(
    "column is ratio times the bicycle angle",
    nclose(
      turning.travels.column!,
      vehicleEntities.RATIO * Math.atan(L / Rr) * DEG,
      1e-9,
    ),
  );
  TestValidator.predicate(
    "inner knuckle",
    nclose(
      turning.travels.frontLeftWheel!,
      Math.atan(L / (Rr - w / 2)) * DEG,
      1e-9,
    ),
  );
  TestValidator.predicate(
    "outer knuckle",
    nclose(
      turning.travels.frontRightWheel!,
      Math.atan(L / (Rr + w / 2)) * DEG,
      1e-9,
    ),
  );
  const end: IAutoMovieMotionPose = arc.pose(arcTrajectory.end);
  const distance: number = arcTrajectory.at(arcTrajectory.end).distance;
  for (const [link, x, z] of [
    ["frontLeftSpin", w / 2, rear],
    ["frontRightSpin", -w / 2, rear],
    ["rearLeftSpin", w / 2, -rear],
    ["rearRightSpin", -w / 2, -rear],
  ] as const)
    TestValidator.predicate(
      `${link} rolls its own radius`,
      nclose(
        (end.travels[link]! / DEG) * r,
        (distance * Math.hypot(Rr - x, z + rear)) / R,
        1e-9,
      ),
    );

  // 4. Backing along the same arc.
  const back: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: vehicleEntities.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "turn", radius: R, angle: 90, reverse: true }],
      cruise: 4,
      acceleration: 2,
      deceleration: 2,
    }),
  });
  TestValidator.predicate(
    "reversing turns the column the other way",
    nclose(back.pose(middle).travels.column!, -turning.travels.column!, 1e-9),
  );

  // 5. Tighter than the lock.
  const least: number = Math.hypot(
    L /
      Math.tan((vehicleEntities.LOCK / vehicleEntities.RATIO / 180) * Math.PI),
    rear,
  );
  const tight: IAutoMovieMotionVehicleDrive.IResult =
    AutoMovieMotionVehicle.drive({
      entity,
      vehicle,
      trajectory: vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "turn", radius: least * 0.9, angle: 45 }],
        cruise: 2,
        acceleration: 1,
        deceleration: 1,
      }),
    });
  TestValidator.predicate(
    "a bend past the lock is refused with the least radius",
    !tight.success &&
      tight.axis === "trajectory.legs[0].radius" &&
      tight.feasible !== null &&
      nclose(tight.feasible.minimum!, least, 1e-9),
  );

  // 6. A curvature step at speed, then eased.
  const joined: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 10 },
      { kind: "turn", radius: R, angle: 60 },
    ],
    cruise: 4,
    acceleration: 2,
    deceleration: 2,
  };
  const stepped: IAutoMovieMotionVehicleDrive.IResult =
    AutoMovieMotionVehicle.drive({
      entity,
      vehicle,
      trajectory: vehicleEntities.plan(joined),
    });
  TestValidator.predicate(
    "a curvature step at speed is refused",
    !stepped.success && stepped.axis.startsWith("trajectory"),
  );
  const easedTrajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan(
    {
      ...joined,
      transition: 4,
    },
  );
  const eased: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: easedTrajectory,
  });
  const dt: number = 1e-3;
  let worst: number = 0;
  for (
    let t: number = easedTrajectory.knots[0]!;
    t + dt <= easedTrajectory.end;
    t += dt
  ) {
    // The column's rate bound, d(ratio atan(L κ / c))/dt ≤ ratio L |κ'| v,
    // at the larger of the step's two ends, since a step may cross a knot.
    const rates: number[] = [t, t + dt].map((s: number): number => {
      const state: IAutoMovieMotionTrajectory.IState = easedTrajectory.at(s);
      return Math.abs(state.curvatureRate) * state.speed;
    });
    const bound: number =
      vehicleEntities.RATIO * L * Math.max(...rates) * DEG * dt;
    const change: number = Math.abs(
      eased.pose(t + dt).travels.column! - eased.pose(t).travels.column!,
    );
    worst = Math.max(worst, change - bound * 1.01 - 1e-9);
  }
  TestValidator.predicate("the eased column moves continuously", worst <= 0);

  // 7. Pedals.
  for (const seconds of sweep(straight)) {
    const state: IAutoMovieMotionTrajectory.IState = straight.at(seconds);
    const load: number =
      state.speed === 0 ? 0 : 0.012 * 9.80665 + 3e-4 * state.speed ** 2;
    const asked: number = state.acceleration + load;
    const pose: IAutoMovieMotionPose = line.pose(seconds);
    TestValidator.predicate(
      `pedals at ${seconds}`,
      nclose(
        pose.travels.accelerator!,
        0.05 * Math.min(1, Math.max(0, asked / 3)),
      ) &&
        nclose(
          pose.travels.brake!,
          0.05 * Math.min(1, Math.max(0, -asked / 6)),
        ),
    );
  }
  const cruise: number = straight.when(10);
  TestValidator.predicate(
    "cruising holds the accelerator partly pressed",
    line.pose(cruise).travels.accelerator! > 0 &&
      line.pose(cruise).travels.brake === 0,
  );
  TestValidator.predicate(
    "both pedals are released at rest",
    line.pose(straight.end + 0.5).travels.accelerator === 0 &&
      line.pose(straight.end + 0.5).travels.brake === 0,
  );

  let surfaceReads: number = 0;
  const surface: IAutoMovieMotionGround = { height: (): number => 0.25 };
  const fitted: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: straight,
    surface: (): IAutoMovieMotionGround => {
      ++surfaceReads;
      return surface;
    },
  });
  const expectedReads: number = surfaceReads + 1;
  const surfacePose: IAutoMovieMotionPose = fitted.pose(cruise);
  TestValidator.equals("one surface per sample", surfaceReads, expectedReads);
  TestValidator.predicate(
    "the car follows the raised surface",
    nclose(surfacePose.root.position.y, 0.25, 1e-12),
  );
}

/* Plan a ride, failing the case on a refusal. */
function drive(
  props: IAutoMovieMotionVehicleDrive.IProps<vehicleEntities.CarLink>,
): IAutoMovieMotionEntityPlan<vehicleEntities.CarLink> {
  const result: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.CarLink> =
    AutoMovieMotionVehicle.drive(props);
  if (!result.success)
    throw new Error(`the ride is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

/* Twenty seconds spread over a trajectory's window, its ends included. */
function sweep(trajectory: IAutoMovieMotionTrajectory.IPlan): number[] {
  const from: number = trajectory.knots[0]!;
  return Array.from(
    { length: 21 },
    (_: unknown, i: number): number =>
      from + ((trajectory.end - from) * i) / 20,
  );
}
