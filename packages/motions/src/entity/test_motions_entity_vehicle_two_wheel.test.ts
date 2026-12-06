import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * `AutoMovieMotionVehicle.drive` leans a single-track vehicle into its turns at
 * the steady balance, steers its fork by the caster-corrected kinematic angle,
 * and turns its crank by the driven wheel's roll over the gear's development.
 *
 * Scenarios:
 *
 * 1. Cruising a left arc of radius `R` at `v`, the root's up leans toward its left
 *    by `φ = atan(v² / (g R))` (knife-edge tyre).
 * 2. The fork turns `atan(L κ cos φ / cos ε)`.
 * 3. The rear wheel, under the root, rolls the trajectory's distance, and the front
 *    wheel `hypot(1, L κ)` times it through the steady arc.
 * 4. The crank is `360 s / (2π r · 34 / 17)` degrees; each top dead centre instant
 *    falls where the crank reaches a multiple of 180 degrees, the left arm's at
 *    whole turns, and the crank cycle has turned that many halves. The crank
 *    shares the root read and partial quadrature with the wheels.
 * 5. Through a coast the crank holds its value at the coast's start, resumes from
 *    that value, and reads no fixed coast boundaries while sampling.
 * 6. A reversed leg under a chain is refused at the leg's `reverse`.
 * 7. A bend too tight for the lean limit at the cruising speed is refused at its
 *    radius, with `v² / (g tan 50°)` as the least radius.
 * 8. With five gears, the rider pedals at a cadence within the half-step band of
 *    the preferred 80 rpm whenever the wheel is fast enough for the top gear's
 *    band and slow enough for the bottom one's, shifts at `shift<k>`, and the
 *    crank never jumps across a shift. The shift levels share one read per
 *    grid knot, and a shift landing at the knot uses its exact second.
 * 9. Leaned past a 20 degree strike angle in a left bend, the rider stops
 *    pedalling: the crank stands still from `cornerStart` to `cornerEnd` with
 *    the right (outside) pedal down, a whole number of turns, and it never
 *    turns backward while reaching it.
 * 10. With its centre of mass 1 m up, cruising into a left bend on a Bloss
 *     easement, the fork follows the contact path `κ − h φ'' / (v² cos φ)` with
 *     `φ = atan(u)`, `u = v² κ / g`, `φ'' = u'' / (1 + u²) − 2 u u'² / (1 +
 *     u²)²`, `u' = v³ κ' / g` and `u'' = v⁴ κ'' / g` at constant speed: it
 *     turns right just after the easement begins (the countersteer), where the
 *     fork without a height turns left, and on the steady arc it is the fork
 *     without a height.
 * 11. Speeding up through a Bloss easement on a tyre of 3 cm crown, the fork
 *     follows the contact path whose roll acceleration is the central
 *     difference of the crown-corrected lean `atan(u) + asin(c sin atan(u))`
 *     read from the trajectory, within 1e-5 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the single-track vehicle's lean, fork, wheels, crank, coasts, gears, cornering stop and countersteer, and the reverse and lean refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Rides real trajectories through `AutoMovieMotionVehicle.drive` and reads only the planned root, link values, cycles, instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The lean `atan(v² / (g R))`, the fork angle, the gear's development, the cadence band and the countersteer's closed form come from single-track dynamics; a fork turning the wrong way at the easement's start or a crank jumping at a shift fails them.
 */
export function test_motions_entity_vehicle_two_wheel(): void {
  const { entity, vehicle } = vehicleEntities.bicycle();
  const g: number = AutoMovieEngineGravity.STANDARD;
  const DEG: number = 180 / Math.PI;
  const R: number = 20;
  const v: number = 5;
  const kappa: number = 1 / R;
  const trajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "turn", radius: R, angle: 180 }],
    cruise: v,
    acceleration: 2,
    deceleration: 2,
  });
  let reads: number = 0;
  const ride: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: {
      ...trajectory,
      at(t: number): IAutoMovieMotionTrajectory.IState {
        ++reads;
        return trajectory.at(t);
      },
    },
  });
  const start: number = trajectory.knots[0]!;
  const partial: number = start + (trajectory.knots[1]! - start) / 8;
  for (const [t, expected] of [
    [partial, 6],
    [ride.end + 1, 1],
    [start - 1, 1],
    [partial, 6],
  ] as const) {
    reads = 0;
    ride.pose(t);
    TestValidator.equals(
      "shared wheel and crank reads at " + t,
      reads,
      expected,
    );
  }
  const cruising: number[] = [0.35, 0.5, 0.65].map(
    (share: number): number => trajectory.knots[0]! + (trajectory.end - trajectory.knots[0]!) * share,
  );
  const phi: number = Math.atan((v * v) / (g * R));
  for (const seconds of cruising) {
    const state: IAutoMovieMotionTrajectory.IState = trajectory.at(seconds);
    TestValidator.equals(`cruising at ${seconds}`, state.speed, v);
    const root: IAutoMovieRigidTransform = ride.pose(seconds).root;
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      root.rotation,
      Y,
    );
    const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      X,
    );
    // 1. The lean toward the left.
    TestValidator.predicate(
      `lean equilibrium at ${seconds}`,
      nclose(Math.asin(dot(up, left)), phi, 1e-9),
    );
    // 2. The fork.
    TestValidator.predicate(
      `fork at ${seconds}`,
      nclose(
        ride.pose(seconds).travels.fork!,
        Math.atan(
          (vehicleEntities.BICYCLE_WHEELBASE * kappa * Math.cos(phi)) /
            Math.cos((vehicleEntities.CASTER / 180) * Math.PI),
        ) * DEG,
        1e-9,
      ),
    );
  }

  // 3. The wheels' rolls.
  const r: number = vehicleEntities.RADIUS;
  const [early, late] = [cruising[0]!, cruising[2]!];
  const run: number = trajectory.at(late).distance - trajectory.at(early).distance;
  function rolled(link: "frontSpin" | "rearSpin"): number {
    return (
      ((ride.pose(late).travels[link]! - ride.pose(early).travels[link]!) /
        DEG) *
      r
    );
  }
  TestValidator.predicate(
    "rear wheel rolls the distance",
    nclose(rolled("rearSpin"), run, 1e-9),
  );
  TestValidator.predicate(
    "front wheel rolls its own path",
    nclose(
      rolled("frontSpin"),
      run * Math.hypot(1, vehicleEntities.BICYCLE_WHEELBASE * kappa),
      1e-9,
    ),
  );

  // 4. The crank and its top dead centres.
  const development: number = 2 * Math.PI * r * (34 / 17);
  for (const seconds of cruising)
    TestValidator.predicate(
      `crank at ${seconds}`,
      nclose(
        ride.pose(seconds).travels.crank!,
        (360 * trajectory.at(seconds).progress) / development,
        1e-9,
      ),
    );
  const crank: IAutoMovieMotionCycle = ride.cycles.find(
    (cycle: IAutoMovieMotionCycle): boolean => cycle.name === "crank",
  )!;
  const centres: IAutoMovieMotionEntityPlan.IInstant[] = ride.instants.filter(
    (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      instant.name.endsWith("TopDeadCentre"),
  );
  TestValidator.equals(
    "one top dead centre per half development",
    centres.length,
    Math.floor((2 * trajectory.length) / development),
  );
  centres.forEach(
    (instant: IAutoMovieMotionEntityPlan.IInstant, i: number): void => {
      const k: number = i + 1;
      TestValidator.equals(
        `centre ${k} names its arm`,
        instant.name,
        k % 2 === 0 ? "leftTopDeadCentre" : "rightTopDeadCentre",
      );
      TestValidator.predicate(
        `crank at centre ${k}`,
        nclose(ride.pose(instant.time).travels.crank!, 180 * k, 1e-6),
      );
      TestValidator.predicate(
        `crank cycle at centre ${k}`,
        nclose(
          crank.count(instant.time) + crank.phase(instant.time),
          k / 2,
          1e-6,
        ),
      );
    },
  );

  // 5. A coast.
  const coastStart: number = trajectory.when(20);
  const coastEnd: number = trajectory.when(30);
  let boundaryReads: number = 0;
  const coasting: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: {
      ...trajectory,
      at: (seconds: number): IAutoMovieMotionTrajectory.IState => {
        if (seconds === coastStart || seconds === coastEnd) ++boundaryReads;
        return trajectory.at(seconds);
      },
    },
    coasts: [{ from: 20, to: 30 }],
  });
  const held: number = coasting.pose(coastStart).travels.crank!;
  boundaryReads = 0;
  for (const metres of [21, 25, 29.9])
    TestValidator.predicate(
      `crank holds through the coast at ${metres} m`,
      nclose(coasting.pose(trajectory.when(metres)).travels.crank!, held, 1e-9),
    );
  TestValidator.predicate(
    "crank resumes from its parked angle after covering a metre",
    nclose(
      coasting.pose(trajectory.when(31)).travels.crank!,
      held + 360 / development,
      1e-9,
    ),
  );
  TestValidator.equals(
    "sampling reuses coast boundary rolls",
    boundaryReads,
    0,
  );

  // 6. A reversed leg.
  const backward: IAutoMovieMotionVehicleDrive.IResult =
    AutoMovieMotionVehicle.drive({
      entity,
      vehicle,
      trajectory: vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 5, reverse: true }],
        cruise: 1,
        acceleration: 1,
        deceleration: 1,
      }),
    });
  TestValidator.predicate(
    "a reversed leg under a chain is refused",
    !backward.success && backward.axis === "trajectory.legs[0].reverse",
  );

  // 7. Too tight for the lean limit.
  const tight: IAutoMovieMotionVehicleDrive.IResult =
    AutoMovieMotionVehicle.drive({
      entity,
      vehicle,
      trajectory: vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "turn", radius: 3, angle: 90 }],
        cruise: 8,
        acceleration: 4,
        deceleration: 4,
      }),
    });
  TestValidator.predicate(
    "a bend past the lean limit is refused with the least radius",
    !tight.success &&
      tight.axis === "trajectory.legs[0].radius" &&
      tight.feasible !== null &&
      nclose(
        tight.feasible.minimum!,
        64 / (g * Math.tan((50 / 180) * Math.PI)),
        1e-9,
      ),
  );

  // 8. Gears.
  const gears: IAutoMovieVehicle.IGear[] = [
    { chainring: 34, sprocket: 28 },
    { chainring: 34, sprocket: 21 },
    { chainring: 34, sprocket: 17 },
    { chainring: 50, sprocket: 17 },
    { chainring: 50, sprocket: 13 },
  ];
  const geared: ReturnType<typeof vehicleEntities.bicycle> =
    vehicleEntities.bicycle(gears);
  const road: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 120 }],
    cruise: 9,
    acceleration: 0.8,
    deceleration: 1,
  });
  const sharedKnot: number =
    road.knots[0]! + (road.knots[1]! - road.knots[0]!) / 4;
  let sharedKnotReads: number = 0;
  const shifting: IAutoMovieMotionEntityPlan = drive({
    entity: geared.entity,
    vehicle: geared.vehicle,
    trajectory: {
      ...road,
      at: (seconds: number): IAutoMovieMotionTrajectory.IState => {
        if (seconds === sharedKnot) ++sharedKnotReads;
        return road.at(seconds);
      },
    },
    cadence: 80,
  });
  TestValidator.equals(
    "all shift levels share one read of a grid knot",
    sharedKnotReads,
    1,
  );
  const developments: number[] = gears
    .map(
      (gear: IAutoMovieVehicle.IGear): number =>
        (2 * Math.PI * r * gear.chainring) / gear.sprocket,
    )
    .sort((a: number, b: number): number => a - b);
  const seamCadence: number =
    60 *
    (road.at(sharedKnot).speed /
      Math.sqrt(developments[0]! * developments[1]!));
  const seamShift: IAutoMovieMotionEntityPlan = drive({
    entity: geared.entity,
    vehicle: geared.vehicle,
    trajectory: road,
    cadence: seamCadence,
  });
  TestValidator.equals(
    "a shift landing on the grid seam owns that exact second",
    seamShift.instants.find(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name === "shift1",
    )?.time,
    sharedKnot,
  );
  let step: number = 1;
  for (let i: number = 1; i < developments.length; ++i)
    step = Math.max(step, developments[i]! / developments[i - 1]!);
  const band: number = Math.sqrt(step);
  const lowest: number = ((80 / 60) * developments[0]!) / band;
  const highest: number = (80 / 60) * developments.at(-1)! * band;
  let checked: number = 0;
  for (
    let t: number = road.knots[0]! + 0.05;
    t < road.end - 0.05;
    t += 0.05
  ) {
    const speed: number = road.at(t).speed;
    if (speed < lowest || speed > highest) continue;
    const h: number = 1e-4;
    const rpm: number =
      ((shifting.pose(t + h).travels.crank! -
        shifting.pose(t - h).travels.crank!) /
        (2 * h) /
        360) *
      60;
    TestValidator.predicate(
      `cadence near 80 rpm at ${t.toFixed(2)} s (${rpm.toFixed(1)})`,
      rpm >= 80 / band - 1e-3 && rpm <= 80 * band + 1e-3,
    );
    ++checked;
  }
  TestValidator.predicate("cadence was checked", checked > 20);
  const shifts: IAutoMovieMotionEntityPlan.IInstant[] =
    shifting.instants.filter(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name.startsWith("shift"),
    );
  TestValidator.predicate(
    "the rider shifts through the gears",
    shifts.length >= 4,
  );
  for (const shift of shifts)
    TestValidator.predicate(
      `no jump across ${shift.name}`,
      Math.abs(
        shifting.pose(shift.time + 1e-6).travels.crank! -
          shifting.pose(shift.time - 1e-6).travels.crank!,
      ) < 1e-2,
    );

  // 9. Freewheeling a leaned corner, outside pedal down.
  const cornering: ReturnType<typeof vehicleEntities.bicycle> =
    vehicleEntities.bicycle(undefined, 20);
  const bend: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 30 },
      { kind: "turn", radius: 12, angle: 120 },
      { kind: "straight", length: 30 },
    ],
    cruise: 7,
    acceleration: 1,
    deceleration: 1,
    transition: 6,
  });
  const corner: IAutoMovieMotionEntityPlan = drive({
    entity: cornering.entity,
    vehicle: cornering.vehicle,
    trajectory: bend,
  });
  const begins: IAutoMovieMotionEntityPlan.IInstant | undefined =
    corner.instants.find(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name === "cornerStart",
    );
  const ends: IAutoMovieMotionEntityPlan.IInstant | undefined =
    corner.instants.find(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name === "cornerEnd",
    );
  TestValidator.predicate(
    "the corner is freewheeled",
    begins !== undefined && ends !== undefined,
  );
  const parked: number = corner.pose(begins!.time).travels.crank!;
  TestValidator.predicate(
    "the outside (right) pedal is down",
    nclose(parked / 360, Math.round(parked / 360), 1e-9),
  );
  for (const share of [0.2, 0.5, 0.8])
    TestValidator.predicate(
      `the crank stands still at ${share} of the corner`,
      nclose(
        corner.pose(begins!.time + (ends!.time - begins!.time) * share)
          .travels.crank!,
        parked,
        1e-9,
      ),
    );
  let reversal: number = 0;
  let last: number = corner.pose(bend.knots[0]!).travels.crank!;
  for (let t: number = bend.knots[0]!; t <= bend.end; t += 0.01) {
    const value: number = corner.pose(t).travels.crank!;
    reversal = Math.max(reversal, last - value);
    last = value;
  }
  TestValidator.predicate("the crank never turns backward", reversal <= 1e-9);

  // 10. Countersteer.
  const arc: number = 15;
  const T: number = 8;
  const pace: number = 5;
  const entering: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 30 },
      { kind: "turn", radius: arc, angle: 90 },
      { kind: "straight", length: 30 },
    ],
    cruise: pace,
    acceleration: 1,
    deceleration: 1,
    transition: T,
    easement: "bloss",
  });
  const plain: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle,
    trajectory: entering,
  });
  const leaning: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle: { ...vehicle, height: 1 },
    trajectory: entering,
  });
  const entry: number = 30 - T / 2;
  for (const t of [0.05, 0.2, 0.35]) {
    const seconds: number = entering.when(entry + t * T);
    const state: IAutoMovieMotionTrajectory.IState = entering.at(seconds);
    // Closed form at constant speed on the Bloss easement.
    const kappa: number = (t * t * (3 - 2 * t)) / arc;
    const rate: number = (6 * t * (1 - t)) / (arc * T);
    const second: number = (6 * (1 - 2 * t)) / (arc * T * T);
    const u: number = (pace * pace * kappa) / g;
    const u1: number = (pace * pace * pace * rate) / g;
    const u2: number = (pace * pace * pace * pace * second) / g;
    const roll: number =
      u2 / (1 + u * u) - (2 * u * u1 * u1) / ((1 + u * u) * (1 + u * u));
    const phi: number = Math.atan(u);
    const contact: number = kappa - roll / (pace * pace * Math.cos(phi));
    const expected: number =
      Math.atan(
        (vehicleEntities.BICYCLE_WHEELBASE * contact * Math.cos(phi)) /
          Math.cos((vehicleEntities.CASTER / 180) * Math.PI),
      ) * DEG;
    TestValidator.equals(`constant speed at ${t}`, state.speed, pace);
    TestValidator.predicate(
      `fork on the contact path at ${t}`,
      nclose(leaning.pose(seconds).travels.fork!, expected, 1e-9),
    );
  }
  const onset: number = entering.when(entry + 0.05 * T);
  TestValidator.predicate(
    "countersteer at the bend's entry",
    leaning.pose(onset).travels.fork! < 0 &&
      plain.pose(onset).travels.fork! > 0,
  );
  const steady: number = entering.when(30 + (arc * Math.PI) / 4);
  TestValidator.predicate(
    "the steady arc's fork",
    nclose(
      leaning.pose(steady).travels.fork!,
      plain.pose(steady).travels.fork!,
      1e-6,
    ),
  );

  // 11. Countersteer while speeding up, on a tyre.
  const tyre: IAutoMovieMotionVehicle.ITyre = { crown: 0.03, height: 1 };
  const rising: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 12 },
      { kind: "turn", radius: arc, angle: 90 },
    ],
    cruise: 8,
    acceleration: 0.5,
    deceleration: 1,
    transition: T,
    easement: "bloss",
  });
  const tyred: IAutoMovieMotionEntityPlan = drive({
    entity,
    vehicle: { ...vehicle, height: 1, tyre },
    trajectory: rising,
  });
  // The lean with the tyre's crown correction, read from the trajectory alone.
  function leanAt(seconds: number): number {
    const state: IAutoMovieMotionTrajectory.IState = rising.at(seconds);
    const ideal: number = Math.atan(
      (state.speed * state.speed * state.curvature) / g,
    );
    return (
      ideal +
      Math.asin((tyre.crown * Math.sin(ideal)) / (tyre.height - tyre.crown))
    );
  }
  const h: number = 1e-3;
  for (const t of [0.15, 0.5, 0.8]) {
    const seconds: number = rising.when(12 - T / 2 + t * T);
    const state: IAutoMovieMotionTrajectory.IState = rising.at(seconds);
    const phi: number = leanAt(seconds);
    const roll: number =
      (leanAt(seconds + h) - 2 * phi + leanAt(seconds - h)) / (h * h);
    const contact: number =
      state.curvature - roll / (state.speed * state.speed * Math.cos(phi));
    TestValidator.predicate(
      `speeding up through the easement at ${t}`,
      state.acceleration === 0.5,
    );
    TestValidator.predicate(
      `fork on the accelerating contact path at ${t}`,
      nclose(
        tyred.pose(seconds).travels.fork!,
        Math.atan(
          (vehicleEntities.BICYCLE_WHEELBASE * contact * Math.cos(phi)) /
            Math.cos((vehicleEntities.CASTER / 180) * Math.PI),
        ) * DEG,
        1e-5,
      ),
    );
  }
}

/* Plan a ride, failing the case on a refusal. */
function drive(
  props: IAutoMovieMotionVehicleDrive.IProps<vehicleEntities.BicycleLink>,
): IAutoMovieMotionEntityPlan<vehicleEntities.BicycleLink> {
  const result: IAutoMovieMotionVehicleDrive.IResult<vehicleEntities.BicycleLink> =
    AutoMovieMotionVehicle.drive(props);
  if (!result.success)
    throw new Error(`the ride is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

/* The dot product. */
function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/* The unit X axis, the vehicle's left. */
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/* The unit Y axis, up. */
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
