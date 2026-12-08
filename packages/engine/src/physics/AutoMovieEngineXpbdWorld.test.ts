import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalJointChart,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineXpbdBody,
  AutoMovieEngineXpbdJoint,
  AutoMovieEngineXpbdWorld,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

/** A two-link arm on a base. */
interface IArm {
  world: AutoMovieEngineXpbdWorld;
  base: AutoMovieEngineXpbdBody;
  upper: AutoMovieEngineXpbdBody;
  fore: AutoMovieEngineXpbdBody;
  shoulder: AutoMovieEngineXpbdJoint;
  elbow: AutoMovieEngineXpbdJoint;
}

/** A frame's eight readings. */
interface IReading {
  /** The phalanges' largest angular speed, radians per second. */
  spin: number[];

  /** The largest joint anchor gap, metres. */
  gap: number[];
}

/** One link of the chain, its body frame at its proximal joint. */
interface ILink {
  name: string;
  length: number;
  mass: number;
  inertia: IAutoMovieVector3;
  axes: IAutoMoviePhysicalJointAxis[];
  order: IAutoMoviePhysicalJointAxis["axis"][];
  turn: number[];
}

/** Step the chain one 1/120 s frame at a number of substeps. */
function frame(substeps: number): IReading {
  function axis(
    name: IAutoMoviePhysicalJointAxis["axis"],
    minimum: number,
    maximum: number,
    stiffness: number,
    damping: number,
  ): IAutoMoviePhysicalJointAxis {
    return {
      axis: name,
      minimum,
      maximum,
      stiffness,
      damping,
      maximumTorque: stiffness,
      channel: name,
    };
  }
  const links: ILink[] = [
    {
      name: "upper",
      length: 0.3,
      mass: 2.1,
      inertia: { x: 0.002, y: 0.016, z: 0.016 },
      axes: [
        axis("z", -2, 1.5, 70, 10),
        axis("y", -1, 1, 70, 10),
        axis("x", -0.5, 0.5, 70, 10),
      ],
      order: ["z", "y", "x"],
      turn: [1.2, 0.9, 0.4],
    },
    {
      name: "fore",
      length: 0.25,
      mass: 1.2,
      inertia: { x: 0.001, y: 0.006, z: 0.006 },
      axes: [axis("z", 0, 2.5, 60, 4)],
      order: ["x", "y", "z"],
      turn: [0, 0, 0.3],
    },
    {
      name: "hand",
      length: 0.08,
      mass: 0.3,
      inertia: { x: 2e-4, y: 4e-4, z: 4e-4 },
      axes: [axis("z", -1.2, 1.4, 17, 0.5), axis("y", -0.5, 0.35, 17, 0.5)],
      order: ["x", "y", "z"],
      turn: [0, 0.1, 0.2],
    },
    {
      name: "proximal",
      length: 0.045,
      mass: 0.025,
      inertia: { x: 1e-6, y: 5e-6, z: 5e-6 },
      axes: [
        axis("z", -1.57, 0.78, 1.5, 0.02),
        axis("y", -0.52, 0.52, 1.5, 0.02),
      ],
      order: ["x", "y", "z"],
      turn: [0, 0.1, 0.2],
    },
    {
      name: "intermediate",
      length: 0.028,
      mass: 0.015,
      inertia: { x: 5e-7, y: 1.5e-6, z: 1.5e-6 },
      axes: [axis("z", 0, 2, 0.75, 0.01)],
      order: ["x", "y", "z"],
      turn: [0, 0, 0],
    },
    {
      name: "distal",
      length: 0.02,
      mass: 0.0064,
      inertia: { x: 2.2e-7, y: 6.6e-7, z: 6.6e-7 },
      axes: [axis("z", -0.35, 1.57, 0.3, 0.004)],
      order: ["x", "y", "z"],
      turn: [0, 0, 0],
    },
  ];
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
    x: 0,
    y: -9.81,
    z: 0,
  });
  world.timestep = 1 / (120 * substeps);
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const bodies: AutoMovieEngineXpbdBody[] = [
    world.createBody(false, {
      position: { x: 0, y: 0, z: 0 },
      rotation: identity,
    }),
  ];
  const joints: {
    joint: IAutoMoviePhysicalJoint;
    native: AutoMovieEngineXpbdJoint;
    target: IAutoMovieQuaternion;
  }[] = [];
  let parent: { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } =
    { position: { x: 0, y: 0, z: 0 }, rotation: identity };
  let reach: number = 0;
  for (const link of links) {
    const relative: IAutoMovieQuaternion =
      AutoMovieEnginePhysicalJointChart.prepareCompose(link.order)(link.turn);
    const pose: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
    } = {
      position: AutoMovieEnginePhysics.preparePhysicalSupportPoint({
        x: reach,
        y: 0,
        z: 0,
      })(parent),
      rotation: AutoMovieEngineQuaternion.multiply(parent.rotation, relative),
    };
    const body: AutoMovieEngineXpbdBody = world.createBody(true, pose);
    body.setMass(
      link.mass,
      { x: link.length / 2, y: 0, z: 0 },
      link.inertia,
      identity,
    );
    const joint: IAutoMoviePhysicalJoint = {
      id: link.name,
      parent: joints.at(-1)?.joint.child ?? "base",
      child: link.name,
      parentFrame: { position: { x: reach, y: 0, z: 0 }, rotation: identity },
      childFrame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      axes: link.axes,
      order: link.order,
    };
    joints.push({
      joint,
      native: world.createJoint(joint, bodies.at(-1)!, body),
      target: relative,
    });
    bodies.push(body);
    parent = pose;
    reach = link.length;
  }
  const step = world.prepareStep();
  const configure = joints.map(({ joint }) =>
    AutoMovieEnginePhysics.prepareConfigurePhysicalJointMotor({ world, joint }),
  );
  const reading: IReading = { spin: [], gap: [] };
  for (let substep: number = 1; substep <= substeps; substep++) {
    joints.forEach(({ native, target }, index: number): void => {
      const above: AutoMovieEngineXpbdBody = bodies[index]!;
      const below: AutoMovieEngineXpbdBody = bodies[index + 1]!;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        above.rotation(),
      );
      const configured = configure[index]!({
        current: AutoMovieEngineQuaternion.multiply(inverse, below.rotation()),
        target,
        velocity: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(below.angvel(), above.angvel()),
        ),
        targetVelocity: { x: 0, y: 0, z: 0 },
        strength: 1,
      });
      for (const [axis, motor] of configured.motors.entries())
        native.motors[axis] = motor;
    });
    step();
    if (substep % (substeps / 8) !== 0) continue;
    reading.spin.push(
      Math.max(
        ...bodies
          .slice(4)
          .map((body: AutoMovieEngineXpbdBody): number =>
            AutoMovieEngineVector3.length(body.angvel()),
          ),
      ),
    );
    reading.gap.push(
      Math.max(
        ...joints.map(({ joint }, index: number): number =>
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEnginePhysics.preparePhysicalSupportPoint(
                joint.parentFrame.position,
              )({
                position: bodies[index]!.translation(),
                rotation: bodies[index]!.rotation(),
              }),
              AutoMovieEnginePhysics.preparePhysicalSupportPoint(
                joint.childFrame.position,
              )({
                position: bodies[index + 1]!.translation(),
                rotation: bodies[index + 1]!.rotation(),
              }),
            ),
          ),
        ),
      ),
    );
  }
  return reading;
}

/** The solver's float32 rounding of a body's place, metres. */
const NATIVE: number = 1e-7;

/**
 * The residual motion of a settled body and a limit's overshoot, m/s and
 * radians: the compliant contacts and joints leave a creep under a thousandth.
 */
const AT_REST: number = 1e-3;

/**
 * How far a block on a slope steeper friction holds may creep in two seconds,
 * metres: under a tenth of a millimetre of compliant drift.
 */
const STATIC: number = 1e-4;

describe("AutoMovieEngineXpbdWorld", (): void => {
  /**
   * Joint motors move whole articulations: one substep's motor impulse meets the
   * inertia of every body below the joint.
   *
   * Scenarios:
   *
   * 1. A shoulder motor on a two-link arm hanging from a fixed base, its elbow free,
   *    reaches the planar double pendulum's backward-Euler closed form `qd1 = h c
   *    s / (M11 - M12^2 / M22 + h c)` and `qd2 = -(M12 / M22) qd1` from rest in
   *    one substep.
   * 2. The same motor held at its torque cap gives the generalized impulse `tau h`
   *    on the shoulder alone: `qd = M^-1 (tau h, 0)`.
   * 3. On a free torso, shoulder and elbow motors driving opposite ways keep the
   *    system's linear and angular momentum at zero and both anchors together.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains that a motor drives its whole articulation with a coupled inertia and respects its impulse cap.
   * @evidence contracts/development/testing.md#behavioral-verification Steps a two-link arm from rest under normal and capped shoulder drives and drives a free torso internally in opposite directions.
   * @evidence contracts/development/testing.md#independent-expectations The inverse double-pendulum mass matrix gives both angular speeds. A capped impulse is τh and a free internal motor pair must conserve total linear and angular momentum.
   */
  test("joint motors move whole articulations", async (): Promise<void> => {
    const findings: string[] = [];
    const h: number = 1 / 240;
    const m1: number = 2;
    const i1: number = 0.02;
    const c1: number = 0.15;
    const l1: number = 0.3;
    const m2: number = 1.5;
    const i2: number = 0.015;
    const c2: number = 0.12;
    const m11: number =
      i1 + m1 * c1 * c1 + i2 + m2 * (l1 * l1 + c2 * c2 + 2 * l1 * c2);
    const m12: number = i2 + m2 * (c2 * c2 + l1 * c2);
    const m22: number = i2 + m2 * c2 * c2;
    const tolerance: number = 1e-9;

    // 1. Free damper on a fixed base.
    {
      const damping: number = 50;
      const speed: number = 2;
      const arm: IArm = build(false);
      arm.shoulder.motors[2] = { speed, damping, maximumTorque: 1000 };
      arm.world.prepareStep()();
      const expected: number =
        (h * damping * speed) / (m11 - (m12 * m12) / m22 + h * damping);
      compare("damped shoulder", arm, expected, -(m12 / m22) * expected);
    }

    // 2. Capped motor on a fixed base.
    {
      const torque: number = 1;
      const arm: IArm = build(false);
      arm.shoulder.motors[2] = {
        speed: 100,
        damping: 50,
        maximumTorque: torque,
      };
      arm.world.prepareStep()();
      const det: number = m11 * m22 - m12 * m12;
      compare(
        "capped shoulder",
        arm,
        (torque * h * m22) / det,
        (-torque * h * m12) / det,
      );
    }

    // 3. Free torso: momentum and anchors.
    {
      const arm: IArm = build(true);
      arm.shoulder.motors[2] = {
        speed: 2,
        damping: 50,
        maximumTorque: 1000,
      };
      arm.elbow.motors[2] = { speed: -1, damping: 30, maximumTorque: 1000 };
      arm.world.prepareStep()();
      const bodies: AutoMovieEngineXpbdBody[] = [arm.base, arm.upper, arm.fore];
      let linear: IAutoMovieVector3 = origin();
      let angular: IAutoMovieVector3 = origin();
      for (const body of bodies) {
        const momentum: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          body.linvel(),
          body.mass(),
        );
        linear = AutoMovieEngineVector3.add(linear, momentum);
        angular = AutoMovieEngineVector3.add(
          angular,
          AutoMovieEngineVector3.add(
            body.worldInertia(body.angvel()),
            AutoMovieEngineVector3.cross(body.translation(), momentum),
          ),
        );
      }
      if (!(AutoMovieEngineVector3.length(linear) < tolerance))
        findings.push(`free torso linear momentum ${JSON.stringify(linear)}`);
      if (!(AutoMovieEngineVector3.length(angular) < tolerance))
        findings.push(`free torso angular momentum ${JSON.stringify(angular)}`);
      const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        arm.upper.velocityAtPoint(origin()),
        arm.base.velocityAtPoint(origin()),
      );
      const elbowPoint: IAutoMovieVector3 = { x: 0, y: -l1, z: 0 };
      const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        arm.fore.velocityAtPoint(elbowPoint),
        arm.upper.velocityAtPoint(elbowPoint),
      );
      if (!(AutoMovieEngineVector3.length(shoulder) < tolerance))
        findings.push(`shoulder anchors part at ${AutoMovieEngineVector3.length(shoulder)} m/s`);
      if (!(AutoMovieEngineVector3.length(elbow) < tolerance))
        findings.push(`elbow anchors part at ${AutoMovieEngineVector3.length(elbow)} m/s`);
      if (!(arm.upper.angvel().z - arm.base.angvel().z > 0))
        findings.push("free shoulder does not turn toward its speed");
    }

    assert.deepEqual(findings, [], "motors move whole articulations");

    /** Compare the shoulder's and elbow's relative angular velocities about z. */
    function compare(
      label: string,
      arm: IArm,
      shoulder: number,
      elbow: number,
    ): void {
      const q1: number = arm.upper.angvel().z - arm.base.angvel().z;
      const q2: number = arm.fore.angvel().z - arm.upper.angvel().z;
      if (!(Math.abs(q1 - shoulder) < tolerance * Math.abs(shoulder)))
        findings.push(`${label}: shoulder ${q1} rad/s, expected ${shoulder}`);
      if (!(Math.abs(q2 - elbow) < tolerance * Math.abs(elbow)))
        findings.push(`${label}: elbow ${q2} rad/s, expected ${elbow}`);
    }

    /** A gravity-free arm hanging along -y from a base at the origin. */
    function build(free: boolean): IArm {
      const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(
        origin(),
      );
      world.timestep = h;
      const base: AutoMovieEngineXpbdBody = world.createBody(free, {
        position: origin(),
        rotation: identity(),
      });
      if (free)
        base.setMass(10, origin(), { x: 0.2, y: 0.2, z: 0.2 }, identity());
      const upper: AutoMovieEngineXpbdBody = world.createBody(true, {
        position: { x: 0, y: -c1, z: 0 },
        rotation: identity(),
      });
      upper.setMass(m1, origin(), { x: i1, y: 0.004, z: i1 }, identity());
      const fore: AutoMovieEngineXpbdBody = world.createBody(true, {
        position: { x: 0, y: -l1 - c2, z: 0 },
        rotation: identity(),
      });
      fore.setMass(m2, origin(), { x: i2, y: 0.003, z: i2 }, identity());
      const shoulder: AutoMovieEngineXpbdJoint = world.createJoint(
        ball("shoulder", "base", "upper", origin(), { x: 0, y: c1, z: 0 }),
        base,
        upper,
      );
      const elbow: AutoMovieEngineXpbdJoint = world.createJoint(
        ball(
          "elbow",
          "upper",
          "fore",
          { x: 0, y: -(l1 - c1), z: 0 },
          { x: 0, y: c2, z: 0 },
        ),
        upper,
        fore,
      );
      return { world, base, upper, fore, shoulder, elbow };
    }

    /** A three-axis joint with wide limits. */
    function ball(
      id: string,
      parent: string,
      child: string,
      parentAnchor: IAutoMovieVector3,
      childAnchor: IAutoMovieVector3,
    ): IAutoMoviePhysicalJoint {
      return {
        id,
        parent,
        child,
        parentFrame: { position: parentAnchor, rotation: identity() },
        childFrame: { position: childAnchor, rotation: identity() },
        axes: (["x", "y", "z"] as const).map(
          (name: "x" | "y" | "z"): IAutoMoviePhysicalJointAxis => ({
            axis: name,
            minimum: -3,
            maximum: 3,
            stiffness: 0,
            damping: 0,
            maximumTorque: 0,
            channel: name,
          }),
        ),
      };
    }

    /** The zero vector. */
    function origin(): IAutoMovieVector3 {
      return { x: 0, y: 0, z: 0 };
    }

    /** The identity rotation. */
    function identity(): IAutoMovieQuaternion {
      return { x: 0, y: 0, z: 0, w: 1 };
    }
  });

  /**
   * Light links under held joint motors converge with the substep: a synthetic
   * arm and finger, an upper arm on a ball joint charted abduction, flexion and
   * twist, a forearm, a hand and three phalanges of 25, 15 and 6.4 grams, hang
   * from a fixed base under gravity, every joint's motor reconfigured each
   * substep to hold its starting angles, as the world's tracking does. The
   * shoulder starts at chart angles (1.2, 0.9, 0.4), inside its box although its
   * independent twist coordinate of flexion reads past that end.
   *
   * Scenarios, one 1/120 s frame at 32 and at 64 substeps, read eight times:
   *
   * 1. The phalanges' largest angular speed agrees between the two substeps within a
   *    tenth at every reading.
   * 2. Every joint's anchor gap stays under a micron and no larger at the finer
   *    substep.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains substep convergence for a driven arm and light finger with the actual shoulder chart.
   * @evidence contracts/development/testing.md#behavioral-verification Reconfigures and steps the arm and three phalanges at 32 and 64 substeps per frame, observing eight matched times.
   * @evidence contracts/development/testing.md#independent-expectations Phalange speed readings agree within a tenth across resolutions. Every anchor gap stays below a micron and the finer solve does not increase it.
   */
  test("light links under held joint motors converge with the substep", (): void => {
    const coarse: IReading = frame(32);
    const fine: IReading = frame(64);
    const failures: string[] = [];
    coarse.spin.forEach((spin: number, i: number): void => {
      const other: number = fine.spin[i]!;
      if (Math.abs(spin - other) > 0.1 * Math.max(spin, other))
        failures.push(
          `reading ${i}: the finger turns ${spin} rad/s at 32 substeps, ${other} at 64`,
        );
      const gap: number = coarse.gap[i]!;
      const finer: number = fine.gap[i]!;
      if (
        !(gap < PhysicalTolerance.CONVERGED) ||
        !(finer < PhysicalTolerance.CONVERGED) ||
        !(finer <= gap)
      )
        failures.push(
          `reading ${i}: anchor gaps ${gap} m at 32 substeps, ${finer} m at 64`,
        );
    });
    assert.deepEqual(failures, [], "light links converge with the substep");
  });

  /**
   * The in-house extended position-based dynamics world (Mueller et al. 2020)
   * against closed forms.
   *
   * - A cube resting on the floor sinks to the allowed contact error plus g /
   *   omega^2, the steady state of a compliant contact whose compliance is the
   *   pair's inverse mass over the contact frequency squared, and stays still.
   * - A block on a 30 degree slope stays put when tan 30 < mu, and otherwise slides
   *   with the Coulomb acceleration g (sin 30 - mu cos 30).
   * - A ball dropped onto the floor with restitution 0.5 rebounds to a quarter of
   *   its drop height.
   * - A hinged rod falling under gravity stays inside its joint box, and a ball
   *   joint with a swing-twist limit stays inside its cone.
   * - Two runs of the same scene give identical snapshot bytes, and a run restored
   *   from a mid-run snapshot ends bit for bit where the uninterrupted run ends.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Describes closed-form checks for compliant contact, slope friction, rebound, angular limits and deterministic restore.
   * @evidence contracts/development/testing.md#behavioral-verification Steps native cube, slope, dropped ball and articulated fixtures, then compares repeat and resumed world bytes.
   * @evidence contracts/development/testing.md#independent-expectations Settling penetration is contact allowance plus g/ω², sliding acceleration is g(sin 30° − μ cos 30°), and restitution 0.5 yields one quarter of the drop height.
   */
  test("the in-house extended position-based dynamics world (Mueller et al", async (): Promise<void> => {
    const findings: string[] = [];
    const h: number = 1 / 1920;
    const g: number = 9.81;
    const frequency: number = 240;
    const omega: number = 2 * Math.PI * frequency;
    const allowed: number = 0.0001;

    // 1. Resting cube.
    {
      const world: AutoMovieEngineXpbdWorld = scene();
      const cube: AutoMovieEngineXpbdBody = block(
        world,
        0.1,
        { x: 0, y: 0.1, z: 0 },
        0.7,
      );
      run(world, 1920);
      const depth: number = -(cube.translation().y - 0.1);
      const expected: number = allowed + g / (omega * omega);
      if (!(Math.abs(depth - expected) < 0.25 * (g / (omega * omega)) + NATIVE))
        findings.push(`rest depth ${depth} m, expected ${expected} m`);
      if (
        !(Math.hypot(cube.linvel().x, cube.linvel().y, cube.linvel().z) < AT_REST)
      )
        findings.push(`resting cube moves at ${JSON.stringify(cube.linvel())}`);
    }

    // 2. Slope: static and sliding.
    for (const mu of [0.8, 0.3]) {
      const slope: number = Math.PI / 6;
      const world: AutoMovieEngineXpbdWorld = scene(slope, mu);
      const down: IAutoMovieVector3 = {
        x: Math.cos(slope),
        y: -Math.sin(slope),
        z: 0,
      };
      const normal: IAutoMovieVector3 = {
        x: Math.sin(slope),
        y: Math.cos(slope),
        z: 0,
      };
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-30);
      const piece: AutoMovieEngineXpbdBody = block(
        world,
        0.1,
        { x: normal.x * 0.1, y: normal.y * 0.1, z: 0 },
        mu,
        rotation,
      );
      run(world, 240);
      const start: number = along(piece.translation(), down);
      const v0: number = along(piece.linvel(), down);
      run(world, 480);
      const seconds: number = 480 * h;
      const travelled: number = along(piece.translation(), down) - start;
      if (mu > Math.tan(slope)) {
        if (!(Math.abs(travelled) < STATIC))
          findings.push(`static block slid ${travelled} m`);
      } else {
        const acceleration: number =
          (2 * (travelled - v0 * seconds)) / (seconds * seconds);
        const expected: number = g * (Math.sin(slope) - mu * Math.cos(slope));
        if (!(Math.abs(acceleration - expected) < 0.05 * expected))
          findings.push(
            `sliding acceleration ${acceleration}, expected ${expected}`,
          );
      }
    }

    // 3. Rebound.
    {
      const world: AutoMovieEngineXpbdWorld = scene();
      const ball: AutoMovieEngineXpbdBody = world.createBody(true, {
        position: { x: 0, y: 0.6, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
      ball.setMass(1, origin(), { x: 0.004, y: 0.004, z: 0.004 }, identity());
      world.createCollider(ball, sphere(0.1), 0.5, 0.5, false);
      let apex: number = -Infinity;
      let bounced: boolean = false;
      const step = world.prepareStep();
      for (let i: number = 0; i < 1920; i++) {
        step();
        if (ball.linvel().y > 0) bounced = true;
        if (bounced) apex = Math.max(apex, ball.translation().y - 0.1);
      }
      // The restitution coefficient averages the ball's 0.5 with the floor's 0.5.
      const expected: number = 0.25 * 0.5;
      if (!(Math.abs(apex - expected) < 0.1 * expected))
        findings.push(`rebound apex ${apex} m, expected ${expected} m`);
    }

    // 4. Joint limits.
    for (const limited of ["box", "cone"] as const) {
      const world: AutoMovieEngineXpbdWorld = scene();
      const anchor: AutoMovieEngineXpbdBody = world.createBody(false, {
        position: { x: 0, y: 2, z: 0 },
        rotation: identity(),
      });
      const rod: AutoMovieEngineXpbdBody = world.createBody(true, {
        position: { x: 0, y: 1.75, z: 0 },
        rotation: identity(),
      });
      rod.setMass(1, origin(), { x: 0.02, y: 0.001, z: 0.02 }, identity());
      rod.setLinvel({ x: 2, y: 0, z: 1 });
      const joint: IAutoMoviePhysicalJoint = {
        id: "hinge",
        parent: "anchor",
        child: "rod",
        parentFrame: { position: origin(), rotation: identity() },
        childFrame: { position: { x: 0, y: 0.25, z: 0 }, rotation: identity() },
        axes:
          limited === "box"
            ? [axis("z", -0.5, 0.5)]
            : [axis("x", -3, 3), axis("y", -3, 3), axis("z", -3, 3)],
        ...(limited === "cone"
          ? {
              swingTwist: {
                twistAxis: { x: 0, y: 1, z: 0 },
                swingAxis: { x: 1, y: 0, z: 0 },
                twist: { minimum: -0.2, maximum: 0.2 },
                swingU: { minimum: -0.4, maximum: 0.4 },
                swingV: { minimum: -0.3, maximum: 0.3 },
              },
            }
          : {}),
      };
      world.createJoint(joint, anchor, rod);
      let worst: number = 0;
      const step = world.prepareStep();
      for (let i: number = 0; i < 1920; i++) {
        step();
        const q: IAutoMovieQuaternion = rod.rotation();
        if (limited === "box") {
          const angle: number = 2 * Math.atan(q.z / q.w);
          worst = Math.max(
            worst,
            Math.abs(angle) - 0.5,
            Math.abs(q.x),
            Math.abs(q.y),
          );
        } else {
          const s: number = q.w < 0 ? -1 : 1;
          const twist: number = 2 * Math.atan2(s * q.y, s * q.w);
          const swing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
            q,
            AutoMovieEngineQuaternion.inverse({
              x: 0,
              y: Math.sin(twist / 2),
              z: 0,
              w: Math.cos(twist / 2),
            }),
          );
          const half: number = Math.acos(Math.min(1, Math.abs(swing.w)));
          const scale: number = half > 0 ? (2 * half) / Math.sin(half) : 2;
          const u: number = (swing.w < 0 ? -1 : 1) * swing.x * scale;
          const v: number = (swing.w < 0 ? -1 : 1) * swing.z * scale;
          worst = Math.max(
            worst,
            Math.abs(twist) - 0.2,
            Math.sqrt((u / 0.4) ** 2 + (v / 0.3) ** 2) - 1,
          );
        }
      }
      if (!(worst < AT_REST))
        findings.push(`${limited} limit exceeded by ${worst}`);
    }

    // 5. Determinism and snapshot continuation.
    {
      function play(split?: number): Uint8Array {
        let world: AutoMovieEngineXpbdWorld = scene();
        const cube: AutoMovieEngineXpbdBody = block(
          world,
          0.1,
          { x: 0, y: 0.4, z: 0 },
          0.7,
        );
        cube.setAngvel({ x: 3, y: 1, z: -2 });
        if (split !== undefined) {
          run(world, split);
          world = AutoMovieEngineXpbdWorld.restoreSnapshot(world.takeSnapshot());
        }
        run(world, 960 - (split ?? 0));
        return world.takeSnapshot();
      }
      const first: Uint8Array = play();
      const second: Uint8Array = play();
      const resumed: Uint8Array = play(480);
      if (!equal(first, second)) findings.push("two runs differ");
      if (!equal(first, resumed)) findings.push("a restored run differs");
    }

    assert.deepEqual(findings, [], "the world matches its closed forms");

    /**
     * A world with a kinematic floor box whose top face passes through the
     * origin, tilted about Z.
     */
    function scene(
      tilt: number = 0,
      friction: number = 0.7,
    ): AutoMovieEngineXpbdWorld {
      const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
        x: 0,
        y: -g,
        z: 0,
      });
      world.timestep = h;
      world.allowedError = allowed;
      world.contactFrequency = frequency;
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
          (-tilt * 180) / Math.PI,
        );
      const floor: AutoMovieEngineXpbdBody = world.createBody(false, {
        position: AutoMovieEngineQuaternion.rotateVector(rotation, {
          x: 0,
          y: -0.5,
          z: 0,
        }),
        rotation,
      });
      world.createCollider(
        floor,
        box({ x: 20, y: 0.5, z: 20 }),
        friction,
        0.5,
        false,
      );
      return world;
    }

    /** A one-kilogram cube of half-extent `half`. */
    function block(
      world: AutoMovieEngineXpbdWorld,
      half: number,
      position: IAutoMovieVector3,
      friction: number,
      rotation: IAutoMovieQuaternion = identity(),
    ): AutoMovieEngineXpbdBody {
      const body: AutoMovieEngineXpbdBody = world.createBody(true, {
        position,
        rotation,
      });
      const moment: number = (2 * half) ** 2 / 6;
      body.setMass(1, origin(), { x: moment, y: moment, z: moment }, identity());
      world.createCollider(
        body,
        box({ x: half, y: half, z: half }),
        friction,
        0,
        false,
      );
      return body;
    }

    /** Step a world. */
    function run(world: AutoMovieEngineXpbdWorld, steps: number): void {
      const step = world.prepareStep();
      for (let i: number = 0; i < steps; i++) step();
    }

    /** A component along a unit direction. */
    function along(v: IAutoMovieVector3, d: IAutoMovieVector3): number {
      return v.x * d.x + v.y * d.y + v.z * d.z;
    }

    /** A free angular axis. */
    function axis(
      name: "x" | "y" | "z",
      minimum: number,
      maximum: number,
    ): IAutoMoviePhysicalJoint["axes"][number] {
      return {
        axis: name,
        minimum,
        maximum,
        stiffness: 0,
        damping: 0,
        maximumTorque: 0,
        channel: name,
      };
    }

    /** A centred box shape. */
    function box(halfExtents: IAutoMovieVector3): IAutoMoviePhysicalShape {
      return {
        id: "box",
        material: "solid",
        kind: "box",
        halfExtents,
        transform: { position: origin(), rotation: identity() },
      };
    }

    /** A centred sphere shape. */
    function sphere(radius: number): IAutoMoviePhysicalShape {
      return {
        id: "ball",
        material: "solid",
        kind: "sphere",
        radius,
        transform: { position: origin(), rotation: identity() },
      };
    }

    /** The zero vector. */
    function origin(): IAutoMovieVector3 {
      return { x: 0, y: 0, z: 0 };
    }

    /** The identity rotation. */
    function identity(): IAutoMovieQuaternion {
      return { x: 0, y: 0, z: 0, w: 1 };
    }

    /** Byte equality. */
    function equal(a: Uint8Array, b: Uint8Array): boolean {
      return (
        a.length === b.length &&
        a.every((value: number, index: number): boolean => value === b[index])
      );
    }
  });
});
