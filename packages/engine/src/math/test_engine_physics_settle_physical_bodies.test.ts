import {
  AutoMovieEngineQuaternion,
  AutoMovieEnginePhysicalSimulation as Simulation,
} from "@automovie/engine";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";

/**
 * A passive body that stays still settles (`AutoMovieEnginePhysicalSimulation
 * .compute`, `IAutoMoviePhysicalSimulationInput.IInput.settleDuration`): its
 * pose holds bit for bit, its floor contact stays open, the solver stops once
 * nothing can move it, and an impulse wakes it from the held pose.
 *
 * Fixture: a 1 kg, 0.2 m box, turned 10 degrees about the vertical, dropped
 * flat from 0.25 m onto the floor under gravity with no restitution, tracking
 * withdrawn throughout.
 *
 * Scenarios:
 *
 * 1. From some frame within the film, every frame repeats the held record, with
 *    zero velocities; its floor episode runs to the film's end; and the solver
 *    steps fewer intervals than the film has.
 * 2. With settling disabled by a span longer than the film, no two late frames
 *    repeat and the solver steps every interval.
 * 3. An impulse at 1.8 s, after the box settled: the frames before it equal the
 *    undisturbed run's, and the box moves after it.
 * 4. That edit resumed from the undisturbed run's checkpoint inside the settled
 *    span equals the fresh run bit for bit, frames and receipts.
 * 5. The box spun at 3 rad/s about the vertical before it lands: the floor patch's
 *    torsional friction stops the spin by 0.4 s, and the box settles. Without
 *    it the box kept turning at 0.066 rad/s for the whole film.
 * 6. An unturned box settled before a frictionless twin slides into it at 5 m/s
 *    moves as it does when settling is off. Its bounds meet the twin's within
 *    one substep of the strike, so waking on the substep's starting poses left
 *    it kinematic for that substep: the twin rebounded from it as from a wall
 *    and it moved 0.45 mm.
 * 7. Beside a kinematic arm that holds still and then sweeps into it, the unturned
 *    box settles and holds; the solver stops counting intervals once only the
 *    arm moves, though the arm keeps moving; the arm's bounds wake the box,
 *    which it pushes aside; and a later blow resumed from that run's checkpoint
 *    inside the settled span equals the fresh run bit for bit. Before kinematic
 *    bodies were exempt, the arm kept every interval solved.
 */
export async function test_engine_physics_settle_physical_bodies(): Promise<void> {
  const count: number = DURATION * 120;
  const input: IAutoMoviePhysicalSimulationInput.IInput = scene();
  const settled: IAutoMoviePhysicalSimulation = await Simulation.compute(input);
  const frames: IAutoMoviePhysicalFrame[] = settled.cache.frames;
  const held: number = firstHeld(frames);
  // The last floor contact, read back from the end of the receipts.
  let floor: IAutoMovieContactReceipt | undefined;
  for (let i: number = settled.cache.contacts.length - 1; i >= 0; --i) {
    const receipt: IAutoMovieContactReceipt = settled.cache.contacts[i]!;
    if (receipt.a.body === "floor" || receipt.b.body === "floor") {
      floor = receipt;
      break;
    }
  }
  const record: IAutoMoviePhysicalSegmentState = box(frames[count]!);
  TestValidator.equals(
    "a still box holds its pose, its contact and ends its solver steps early",
    {
      settled: held > 0 && held < count * 0.75,
      rest:
        [record.velocity, record.angularVelocity].every(
          (v: IAutoMoviePhysicalSegmentState["velocity"]): boolean =>
            v.x === 0 && v.y === 0 && v.z === 0,
        ) && Math.abs(record.position.y - 0.1) < 0.002,
      contact: floor?.end,
      early: settled.recomputedSteps < count,
    },
    { settled: true, rest: true, contact: DURATION, early: true },
  );

  // 2.
  const restless: IAutoMoviePhysicalSimulation = await Simulation.compute({
    ...structuredClone(input),
    settleDuration: 2 * DURATION,
  });
  TestValidator.equals(
    "a span longer than the film never settles",
    {
      held: firstHeld(restless.cache.frames),
      steps: restless.recomputedSteps,
    },
    { held: -1, steps: count },
  );

  // 3.
  const struck: IAutoMoviePhysicalSimulationInput.IInput =
    structuredClone(input);
  const step: number = Math.round(1.8 * 120);
  struck.impulses.push({
    step,
    body: "box",
    bone: "root",
    point: { ...record.position },
    impulse: { x: 1, y: 0, z: 0 },
  });
  const woken: IAutoMoviePhysicalSimulation = await Simulation.compute(struck);
  TestValidator.predicate(
    "an impulse after settling wakes the box from its held pose",
    held < step - 1 &&
      JSON.stringify(woken.cache.frames.slice(0, step)) ===
        JSON.stringify(frames.slice(0, step)) &&
      box(woken.cache.frames[count]!).position.x > record.position.x + 0.01,
  );

  // 4.
  const resumed: IAutoMoviePhysicalSimulation = await Simulation.compute(
    struck,
    settled,
  );
  TestValidator.equals(
    "a run resumed inside the settled span repeats the fresh run",
    {
      resumedFrom: resumed.recomputedSteps < woken.recomputedSteps,
      frames: JSON.stringify(resumed.cache.frames),
      contacts: JSON.stringify(resumed.cache.contacts),
    },
    {
      resumedFrom: true,
      frames: JSON.stringify(woken.cache.frames),
      contacts: JSON.stringify(woken.cache.contacts),
    },
  );

  // 5. A couple of 0.1 N s at 0.1 m either side of the centre, I = 0.02 / 3.
  const spun: IAutoMoviePhysicalSimulationInput.IInput = structuredClone(input);
  for (const side of [1, -1])
    spun.impulses.push({
      step: 1,
      body: "box",
      bone: "root",
      point: { x: 0.1 * side, y: 0.25, z: 0 },
      impulse: { x: 0, y: 0, z: -0.1 * side },
    });
  const spinning: IAutoMoviePhysicalSimulation = await Simulation.compute(spun);
  const spunHeld: number = firstHeld(spinning.cache.frames);
  TestValidator.equals(
    "a box landing with a spin stops turning and settles",
    {
      spun: box(spinning.cache.frames[12]!).angularVelocity.y > 2.9,
      stopped:
        Math.abs(box(spinning.cache.frames[48]!).angularVelocity.y) < 1e-9,
      settled: spunHeld > 0 && spunHeld < count * 0.75,
    },
    { spun: true, stopped: true, settled: true },
  );

  // 6.
  const asleep: IAutoMoviePhysicalFrame[] = await collide(0.5);
  const awake: IAutoMoviePhysicalFrame[] = await collide(2 * DURATION);
  // The held rest differs from the unsettled box's micro-motion, which the
  // blow's frictional slide carries to a few millimetres by 1.67 s; the wall
  // left the box 0.55 m short.
  TestValidator.predicate(
    "a settled box takes a fast blow as an unsettled one does",
    JSON.stringify(box(asleep[100]!)) === JSON.stringify(box(asleep[149]!)) &&
      box(awake[200]!).position.x > 0.3 &&
      Math.abs(box(asleep[200]!).position.x - box(awake[200]!).position.x) <
        0.02,
  );

  // 7.
  const sweep: IAutoMoviePhysicalSimulationInput.IInput = swept();
  const swung: IAutoMoviePhysicalSimulation = await Simulation.compute(sweep);
  const nudged: IAutoMoviePhysicalSimulationInput.IInput =
    structuredClone(sweep);
  nudged.impulses.push({
    step: 230,
    body: "box",
    bone: "root",
    point: { x: 0, y: 0.1, z: 0 },
    impulse: { x: 0, y: 0, z: 0.5 },
  });
  const fresh: IAutoMoviePhysicalSimulation = await Simulation.compute(nudged);
  const continued: IAutoMoviePhysicalSimulation = await Simulation.compute(
    nudged,
    swung,
  );
  const frames7: IAutoMoviePhysicalFrame[] = swung.cache.frames;
  TestValidator.equals(
    "a kinematic arm neither keeps the solver running nor misses a settled box",
    {
      held:
        JSON.stringify(box(frames7[120]!)) ===
        JSON.stringify(box(frames7[200]!)),
      solved: swung.recomputedSteps < count,
      woken: box(frames7[count]!).position.x > 0.1,
      resumed: continued.recomputedSteps < fresh.recomputedSteps,
      frames: JSON.stringify(continued.cache.frames),
      contacts: JSON.stringify(continued.cache.contacts),
    },
    {
      held: true,
      solved: true,
      woken: true,
      resumed: true,
      frames: JSON.stringify(fresh.cache.frames),
      contacts: JSON.stringify(fresh.cache.contacts),
    },
  );
}

/** Two seconds at 120 Hz. */
const DURATION: number = 2;

/**
 * The unturned box's scene with a kinematic 0.4 m arm at its height 1 m to its
 * left, which holds still until 1 s and then sweeps right at 1 m/s, meeting the
 * settled box at 1.7 s.
 */
function swept(): IAutoMoviePhysicalSimulationInput.IInput {
  const input: IAutoMoviePhysicalSimulationInput.IInput = scene(0);
  const arm: P = structuredClone(input.bodies[0]!.profile);
  arm.id = "arm";
  const shape: P["segments"][number]["shapes"][number] =
    arm.segments[0]!.shapes[0]!;
  if (shape.kind === "box") shape.halfExtents = { x: 0.2, y: 0.05, z: 0.05 };
  const body: IAutoMoviePhysicalSimulationInput.IBody = PhysicalFixtures.body(
    "arm",
    arm,
    DURATION,
  );
  body.mode = { kind: "kinematic" };
  body.targets.forEach(
    (target: IAutoMoviePhysicalSimulationInput.ITarget, step: number): void => {
      target.segments.root = {
        position: { x: -1 + Math.max(0, step / 120 - 1), y: 0.1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    },
  );
  input.bodies.push(body);
  return input;
}

/**
 * The unturned box's scene with a frictionless twin dropped 0.6 m to its left,
 * which a 5 N s blow at 1.25 s sends sliding into it.
 */
async function collide(
  settleDuration: number,
): Promise<IAutoMoviePhysicalFrame[]> {
  const input: IAutoMoviePhysicalSimulationInput.IInput = scene(0);
  input.settleDuration = settleDuration;
  const slider: P = structuredClone(input.bodies[0]!.profile);
  slider.id = "slider";
  slider.materials[0]!.friction = 0;
  slider.centerOfMass.x = -0.6;
  slider.segments[0]!.neutral.position.x = -0.6;
  input.bodies.push(PhysicalFixtures.body("slider", slider, DURATION));
  input.impulses.push({
    step: 150,
    body: "slider",
    bone: "root",
    point: { x: -0.6, y: 0.1, z: 0 },
    impulse: { x: 5, y: 0, z: 0 },
  });
  return (await Simulation.compute(input)).cache.frames;
}

/** The dropped box's scene, turned `turn` degrees about the vertical. */
function scene(turn: number = 10): IAutoMoviePhysicalSimulationInput.IInput {
  const neutral: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.25, z: 0 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      turn,
    ),
  };
  const profile: P = {
    id: "box",
    mass: 1,
    centerOfMass: { ...neutral.position },
    provenance: "Uniform 1 kg cube, 0.2 m; I = m (2 h^2) / 3 per axis.",
    joints: [],
    materials: [
      {
        id: "wood",
        friction: 0.5,
        restitution: 0,
        compliance: 0,
        damping: 0.02,
      },
    ],
    segments: [
      {
        bone: "root",
        mass: 1,
        neutral,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { x: 0.02 / 3, y: 0.02 / 3, z: 0.02 / 3 },
        inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
        shapes: [
          {
            id: "body",
            material: "wood",
            kind: "box",
            halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
    ],
  };
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    PhysicalFixtures.input(
      [PhysicalFixtures.body("box", profile, DURATION)],
      DURATION,
    );
  input.gravity = { x: 0, y: -9.81, z: 0 };
  input.floor = 0;
  return input;
}

/** The box's root record in a frame. */
function box(frame: IAutoMoviePhysicalFrame): IAutoMoviePhysicalSegmentState {
  return frame.bodies.box!.root!;
}

/**
 * The first frame from which every later frame repeats it, or -1 when the last
 * two frames differ.
 */
function firstHeld(frames: readonly IAutoMoviePhysicalFrame[]): number {
  const last: string = JSON.stringify(box(frames.at(-1)!));
  let index: number = frames.length - 1;
  while (index > 0 && JSON.stringify(box(frames[index - 1]!)) === last) index--;
  return index === frames.length - 1 ? -1 : index;
}
