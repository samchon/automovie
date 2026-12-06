import { AutoMovieEngineMotionRotorcraft } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins stationary hover equilibrium, clocks, and admission through the engine SDK.
 *
 * Scenarios:
 *
 * 1. Four alternating rotors support 4 kg with 9.80665 N each. With
 *    9.80665 N/(rad/s)² each spins at 1 rad/s, with signed blade turns.
 * 2. The body stays level facing +X, and waypoint instants are at 0 and 2 s.
 * 3. Reversed reads and edits to returned records leave the plan unchanged.
 * 4. Inadequate rotor speed, unbalanced geometry, motion and invalid timing refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public rotorcraft entry and its frame, rotor speed and turn readers.
 * @evidence contracts/development/testing.md#independent-expectations Uses matched steady hover forces, unit conversion and the exact level heading quaternion.
 */
export function test_engine_motion_rotorcraft(): void {
  const position: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rotor: Omit<
    AutoMovieEngineMotionRotorcraft.IRotor,
    "position" | "spin"
  > = {
    thrust: 9.80665,
    moment: 1,
    speed: 1,
  };
  const props: AutoMovieEngineMotionRotorcraft.IProps = {
    waypoints: [
      { time: 0, position, velocity: zero, heading: 90 },
      { time: 2, position, heading: 450 },
    ],
    mass: 4,
    inertia: { x: 1, y: 2, z: 3 },
    tilt: 30,
    rotors: [
      { ...rotor, position: { x: 1, y: 0, z: 0 }, spin: "clockwise" },
      { ...rotor, position: { x: 0, y: 0, z: 1 }, spin: "counterclockwise" },
      { ...rotor, position: { x: -1, y: 0, z: 0 }, spin: "clockwise" },
      { ...rotor, position: { x: 0, y: 0, z: -1 }, spin: "counterclockwise" },
    ],
  };
  const result: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEngineMotionRotorcraft.IPlan = result.value;
  const turns: number[] = plan.turns(1);
  const speeds: number[] = plan.rotors(1);
  TestValidator.predicate(
    "matched rotors carry the weight and turn in the input order",
    speeds.length === 4 &&
      speeds.every((speed: number): boolean => nclose(speed, 1, 1e-12)) &&
      nclose(turns[0]!, -57.29577951308232, 1e-10) &&
      nclose(turns[1]!, 57.29577951308232, 1e-10) &&
      nclose(turns[2]!, -57.29577951308232, 1e-10) &&
      nclose(turns[3]!, 57.29577951308232, 1e-10),
  );

  plan.at(1).transform.position.y = -1;
  plan.rotors(1)[0] = 12;
  const frame: IAutoMovieMotionFrameSample = plan.at(0.25);
  TestValidator.predicate(
    "the local clock and body frame are repeatable",
    plan.start === 0 &&
      plan.end === 2 &&
      plan.tilt === 0 &&
      plan.instants.length === 2 &&
      plan.instants[0]?.time === 0 &&
      plan.instants[0]?.label === "waypoint1" &&
      plan.instants[1]?.time === 2 &&
      plan.instants[1]?.label === "waypoint2" &&
      vclose(frame.transform.position, position, 1e-12) &&
      qclose(
        frame.transform.rotation,
        { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        1e-12,
      ) &&
      vclose(frame.velocity, zero, 1e-12) &&
      vclose(frame.angularVelocity, zero, 1e-12) &&
      vclose(frame.acceleration, zero, 1e-12) &&
      nclose(plan.rotors(0.25)[0]!, 1, 1e-12),
  );
  TestValidator.predicate(
    "the blade turns clamp and rotor speed is zero outside the run",
    plan.turns(-1)[0] === 0 &&
      nclose(plan.turns(4)[0]!, -114.59155902616465, 1e-10) &&
      plan.rotors(-1)[0] === 0 &&
      plan.rotors(4)[0] === 0 &&
      nclose(plan.rotors(2)[0]!, 1, 1e-12),
  );

  const accelerated: AutoMovieEngineMotionRotorcraft.IProps = {
    ...props,
    rotors: props.rotors.map((r) => ({ ...r, speed: 2 })),
    waypoints: [
      { time: 0, position: zero, velocity: zero },
      {
        time: 2,
        position: { x: 8, y: 0, z: 0 },
        velocity: { x: 8, y: 0, z: 0 },
      },
    ],
  };
  const flight = AutoMovieEngineMotionRotorcraft.prepare(accelerated);
  if (!flight.success) throw new Error(flight.fix);
  const bank = Math.atan(4 / 9.80665);
  const sample = flight.value.at(1);
  TestValidator.predicate(
    "four metres per second squared banks the thrust axis toward +X",
    nclose(flight.value.tilt, bank * 180 / Math.PI, 1e-10) &&
      qclose(sample.transform.rotation, { x: 0, y: 0, z: -Math.sin(bank / 2), w: Math.cos(bank / 2) }, 1e-12) &&
      vclose(sample.transform.position, { x: 2, y: 0, z: 0 }, 1e-12) &&
      vclose(sample.velocity, { x: 4, y: 0, z: 0 }, 1e-12) &&
      nclose(flight.value.rotors(1)[0]!, Math.sqrt(1 / Math.cos(bank)), 1e-12),
  );
  const steep = AutoMovieEngineMotionRotorcraft.prepare({
    ...accelerated,
    tilt: 10,
  });
  TestValidator.predicate(
    "the required bank exceeds ten degrees",
    !steep.success && steep.type === "tilt",
  );

  const limited: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare({
      ...props,
      rotors: [
        ...props.rotors.slice(0, 3),
        { ...props.rotors[3]!, speed: 0.5 },
      ],
    });
  TestValidator.predicate(
    "the reported range starts at the minimum rotor speed",
    !limited.success &&
      limited.type === "thrust" &&
      limited.axis === "rotors[3].speed" &&
      nclose(limited.feasible?.minimum ?? 0, 1, 1e-12) &&
      limited.feasible?.unit === "rad/s",
  );

  const offset: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare({
      ...props,
      rotors: [
        ...props.rotors.slice(0, 3),
        { ...props.rotors[3]!, spin: "clockwise" },
      ],
    });
  TestValidator.predicate(
    "a rotor arrangement with unbalanced yaw refuses",
    !offset.success && offset.type === "rotors",
  );
  const moving: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare({
      ...props,
      waypoints: [
        props.waypoints[0]!,
        { time: 2, position: { ...position, z: 5 } },
      ],
    });
  const repeated: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
    AutoMovieEngineMotionRotorcraft.prepare({
      ...props,
      waypoints: [props.waypoints[0]!, { time: 0, position }],
    });
  TestValidator.predicate(
    "moving hover waypoints or duplicate times refuse",
    !moving.success &&
      moving.axis === "waypoints[1].position" &&
      !repeated.success &&
      repeated.axis === "waypoints[1].time",
  );
}
