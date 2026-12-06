import { AutoMovieEngineMotionRotorcraft as Rotorcraft } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const GRAVITY: number = 9.80665;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ARMS: readonly Pick<Rotorcraft.IRotor, "position" | "spin">[] = [
  { position: { x: 1, y: 0, z: 0 }, spin: "clockwise" },
  { position: { x: 0, y: 0, z: 1 }, spin: "counterclockwise" },
  { position: { x: -1, y: 0, z: 0 }, spin: "clockwise" },
  { position: { x: 0, y: 0, z: -1 }, spin: "counterclockwise" },
];
const ROTORS: readonly Rotorcraft.IRotor[] = ARMS.map(
  (arm: Pick<Rotorcraft.IRotor, "position" | "spin">): Rotorcraft.IRotor => ({
    ...arm,
    thrust: GRAVITY,
    moment: 1,
    speed: 3,
  }),
);

/**
 * Pins the body and blades of a cubic ascent with a fixed thrust axis.
 *
 * Scenarios:
 *
 * 1. At time t, y = gt³/6, speed squared is 1 + t, and the body stays level.
 * 2. Shuffled reads and edits to returned samples preserve the analytic turns.
 * 3. A rotor cap just below the endpoint speed or an off-arc waypoint refuses.
 */
export function test_engine_motion_rotorcraft_variable_arc(): void {
  checkBankAndThrust();
  const props: Rotorcraft.IProps = {
    mass: 4,
    inertia: { x: 1, y: 2, z: 3 },
    tilt: 20,
    rotors: ROTORS,
    waypoints: [
      { time: 0, position: ZERO, velocity: ZERO },
      { time: 1, position: { x: 0, y: GRAVITY / 6, z: 0 } },
      {
        time: 2,
        position: { x: 0, y: 4 * GRAVITY / 3, z: 0 },
        velocity: { x: 0, y: 2 * GRAVITY, z: 0 },
      },
    ],
  };
  const result: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare(
    props,
  );
  if (!result.success) throw new Error(result.fix);
  const plan: Rotorcraft.IPlan = result.value;
  plan.at(1).transform.position.y = -100;
  plan.rotors(1)[0] = -100;
  plan.turns(1)[0] = -100;
  for (const t of [1.75, 0, 2, 0.25, 1, 0.25]) {
    const frame: IAutoMovieMotionFrameSample = plan.at(t);
    const turns: number = (120 / Math.PI) * ((1 + t) ** 1.5 - 1);
    TestValidator.predicate(
      `cubic ascent and unwrapped blade travel at ${t} s`,
      vclose(frame.transform.position, { ...ZERO, y: (GRAVITY * t ** 3) / 6 }, 1e-12) &&
        vclose(frame.velocity, { ...ZERO, y: (GRAVITY * t ** 2) / 2 }, 1e-12) &&
        vclose(frame.acceleration, { ...ZERO, y: GRAVITY * t }, 1e-12) &&
        vclose(frame.angularVelocity, ZERO, 1e-12) &&
        qclose(frame.transform.rotation, { ...ZERO, w: 1 }, 1e-12) &&
        plan.rotors(t).every((speed: number): boolean => nclose(speed, Math.sqrt(1 + t), 1e-12)) &&
        plan.turns(t).every((turn: number, i: number): boolean =>
          nclose(turn, i % 2 === 0 ? -turns : turns, 1e-10),
        ),
    );
  }
  TestValidator.predicate(
    "the marked waypoint and held endpoint use the local clock",
    plan.tilt === 0 &&
      plan.instants[1]?.label === "waypoint2" &&
      plan.instants[1]?.time === 1 &&
      vclose(plan.at(3).transform.position, props.waypoints[2]!.position, 1e-12) &&
      vclose(plan.at(3).velocity, ZERO, 1e-12) &&
      vclose(plan.at(3).acceleration, ZERO, 1e-12) &&
      plan.rotors(3).every((speed: number): boolean => speed === 0) &&
      nclose(plan.turns(3)[1]!, plan.turns(2)[1]!, 1e-12),
  );

  const capped: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare({
    ...props,
    rotors: ROTORS.map((rotor: Rotorcraft.IRotor): Rotorcraft.IRotor =>
      ({ ...rotor, speed: 1.73 }),
    ),
  });
  const offArc: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare({
    ...props,
    waypoints: [
      props.waypoints[0]!,
      { time: 1, position: { ...ZERO, y: GRAVITY / 6 + 0.01 } },
      props.waypoints[2]!,
    ],
  });
  TestValidator.predicate(
    "the end-speed limit and the interior path constraint refuse independently",
    !capped.success &&
      capped.type === "thrust" &&
      capped.axis === "rotors[0].speed" &&
      nclose(capped.feasible?.minimum ?? 0, Math.sqrt(3), 1e-12) &&
      !offArc.success &&
      offArc.type === "waypoints" &&
      offArc.axis === "waypoints[1].position",
  );
}

/**
 * Pins changing bank, angular momentum and a rotor limit inside a cubic arc.
 *
 * Scenarios:
 *
 * 1. A horizontal acceleration of 6 + 6t banks the thrust into +X.
 * 2. The pair on X supplies the analytically required torque about body Z.
 * 3. Both ends fit under a speed cap that the positive X rotor exceeds inside.
 */
function checkBankAndThrust(): void {
  const props: Rotorcraft.IProps = {
    mass: 4,
    inertia: { x: 1, y: 2, z: 88 },
    tilt: 65,
    rotors: ROTORS,
    waypoints: [
      { time: 0, position: ZERO, velocity: ZERO },
      { time: 1, position: { ...ZERO, x: 4 }, velocity: { ...ZERO, x: 9 } },
    ],
  };
  const result: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare(
    props,
  );
  if (!result.success) throw new Error(result.fix);
  const plan: Rotorcraft.IPlan = result.value;
  const expected = (t: number, arm: number): number => {
    const a: number = 6 + 6 * t;
    const lift: number = Math.hypot(GRAVITY, a);
    const imbalance: number = (props.inertia.z * 36 * a) / lift ** 4;
    return Math.sqrt(lift / GRAVITY + arm * imbalance);
  };
  for (const t of [0.75, 0, 0.25, 1, 0.25]) {
    const frame: IAutoMovieMotionFrameSample = plan.at(t);
    const a: number = 6 + 6 * t;
    const pitch: number = -Math.atan(a / GRAVITY);
    TestValidator.predicate(
      `changing body axes and allocation at ${t} s`,
      vclose(frame.transform.position, { ...ZERO, x: 3 * t ** 2 + t ** 3 }, 1e-12) &&
        vclose(frame.angularVelocity, { ...ZERO, z: -6 * GRAVITY / (GRAVITY ** 2 + a ** 2) }, 1e-12) &&
        qclose(frame.transform.rotation, { ...ZERO, z: Math.sin(pitch / 2), w: Math.cos(pitch / 2) }, 1e-12) &&
        plan.rotors(t).every((speed: number, i: number): boolean =>
          nclose(speed, expected(t, [1, 0, -1, 0][i]!), 1e-10),
        ),
    );
  }
  const cap: number = 1.507;
  const capped: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare({
    ...props,
    rotors: [{ ...ROTORS[0]!, speed: cap }, ...ROTORS.slice(1)],
  });
  const steep: ReturnType<typeof Rotorcraft.prepare> = Rotorcraft.prepare({
    ...props,
    tilt: 50,
  });
  TestValidator.predicate(
    "the admitted endpoints do not hide an internal rotor overspeed",
    expected(0, 1) < cap &&
      expected(1, 1) < cap &&
      expected(0.25, 1) > cap &&
      !capped.success &&
      capped.type === "thrust" &&
      capped.axis === "rotors[0].speed" &&
      (capped.feasible?.minimum ?? 0) > cap &&
      !steep.success &&
      steep.type === "tilt",
  );
  const turns: number[] = plan.turns(0.6);
  TestValidator.predicate(
    "differential rotor speed accumulates in signed blade travel",
    turns[0]! < turns[2]! &&
      turns[2]! < 0 &&
      turns[1]! > 0 &&
      nclose(turns[1]!, turns[3]!, 1e-10) &&
      nclose(plan.turns(0.6)[0]!, turns[0]!, 1e-10),
  );
}
