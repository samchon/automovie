import {
  AutoMovieEnginePhysicalSimulation,
  AutoMovieEnginePhysicalTargetInterval,
  AutoMovieEnginePhysicsCache,
  AutoMovieEngineXpbdWorld,
  type IAutoMovieEnginePhysicalBinding,
  type IAutoMovieEnginePhysicalSimulationCheckpointCapture,
} from "@automovie/engine";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";

/**
 * A captured checkpoint restores the run as it stood when it was captured,
 * whatever the run did after
 * (`AutoMovieEnginePhysicalSimulation.captureCheckpoint`, then
 * `restorePhysicalSimulationCheckpoint`).
 *
 * A hand-written run of one body at 120 Hz: one contact episode ends before
 * step 10, a second opens after it and is still open at step 20, and the
 * ownership ledger, recovery state, softened tracking and the binding's release
 * set, recovery plan, settled pose and stillness count change between the
 * steps. After step 20 the open episode gains samples and ends later, a third
 * episode opens, ownership and recovery change again and the binding's plan,
 * release set, settled pose and stillness count move.
 *
 * Scenarios:
 *
 * 1. Restoring the checkpoint captured at step 10, with no episode open, gives the
 *    contacts, ownership and recovery state as they stood at step 10.
 * 2. Restoring the one captured at 20, mid-episode, gives them as they stood at
 *    20: the open episode with its end and its samples at 20 only.
 * 3. The controller record restored at 20 holds the open pair, the softened
 *    tracking, the release set, the recovery plan, the settled pose and the
 *    stillness count as they stood at 20.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines what a captured checkpoint owns before and inside a contact episode while later simulation state changes.
 * @evidence contracts/development/testing.md#behavioral-verification Captures typed runs at intervals 10 and 20, grows the open episode and changes ownership, recovery and binding state, then restores both.
 * @evidence contracts/development/testing.md#independent-expectations The declared timeline fixes which receipts and samples exist at each capture. Open-pair, tracking, release and recovery values must match the interval-20 fixture.
 */
export function test_engine_physics_capture_physical_simulation_checkpoint(): void {
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    PhysicalFixtures.input([], 0.25);
  const cache: AutoMovieEnginePhysicsCache = new AutoMovieEnginePhysicsCache(
    "previous",
    input.rate,
    input.duration,
  );
  for (let step: number = 0; step <= 30; step++)
    cache.frames.push({ time: step / input.rate, bodies: {} });
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(
    input.gravity,
  );
  // A balance plan told apart by its step alone.
  function plan(
    step: number,
  ): IAutoMovieEnginePhysicalBinding.IPlannedRecovery {
    return {
      step,
      revision: 0,
      start: 0,
      from: {},
      targets: {},
      rootDrop: 0,
      residuals: {},
      fromRootDrop: 0,
    };
  }
  const segment = world.createBody(true, HELD);
  const bound: IAutoMovieEnginePhysicalSimulationCheckpointCapture["bound"] = {
    ids: ["ball", "rock", "other"],
    bones: [["root"], [], []],
    segments: [[segment], [], []],
    released: [],
    contactReleaseOrder: [],
    planned: [
      AutoMovieEnginePhysicalTargetInterval.prepare(plan(10), input.rate),
    ],
    supportPlanned: [],
    contactTargets: [],
    handoffs: [],
    settled: [],
    still: [],
  };
  const active: IAutoMovieContactReceipt[] = [];
  function capture(step: number): void {
    return AutoMovieEnginePhysicalSimulation.captureCheckpoint({
      cache,
      world,
      bound,
      active,
      step,
    });
  }
  function state(): string {
    return JSON.stringify({
      contacts: cache.contacts,
      ownership: cache.ownership,
      recovery: cache.recovery,
    });
  }

  // Up to step 10: one episode that has ended, nothing open.
  cache.contacts.push(receipt("ended", [2, 5]));
  cache.ownership.push({
    body: "ball",
    bone: "root",
    time: 0,
    kind: "dynamic",
  });
  cache.recovery.ball = { last: "supported", steps: [], offsets: {} };
  capture(10);
  const ten: string = state();

  // Up to step 20: a second episode opens and stays open.
  const open: IAutoMovieContactReceipt = receipt("open", [12, 20]);
  cache.contacts.push(open);
  active.push(open);
  segment.softened = 0.3;
  bound.released[0] = true;
  bound.planned[0] = AutoMovieEnginePhysicalTargetInterval.prepare(
    plan(20),
    input.rate,
  );
  bound.settled[1] = { root: structuredClone(HELD) };
  bound.still[0] = 3;
  cache.ownership.push({
    body: "ball",
    bone: "root",
    time: 0.15,
    kind: "return",
  });
  cache.recovery.ball.offsets = { root: { x: 0.1, y: 0, z: 0 } };
  capture(20);
  const twenty: string = state();

  // After step 20, as later steps would.
  open.samples!.push(sample(24), sample(28));
  open.end = 28 / 120;
  cache.contacts.push(receipt("later", [26]));
  cache.ownership.push({
    body: "ball",
    bone: "root",
    time: 0.2,
    kind: "authored",
  });
  cache.recovery.ball.last = "recovery";
  cache.recovery.ball.offsets.root!.x = 0.5;
  bound.planned[0] = AutoMovieEnginePhysicalTargetInterval.prepare(
    plan(99),
    input.rate,
  );
  bound.settled[1]!.root!.position.x = 7;
  bound.still[0] = 9;
  bound.released[2] = true;
  segment.softened = 0.9;

  const run: IAutoMoviePhysicalSimulation = {
    input,
    cache,
    recomputedSteps: 30,
    tracking: [],
    trackingAt: (): IAutoMoviePhysicalSimulationInput.IDiagnostic[] => [],
  };
  function restore(start: number): AutoMovieEnginePhysicsCache {
    const restored: AutoMovieEnginePhysicsCache =
      new AutoMovieEnginePhysicsCache("previous", input.rate, input.duration);
    AutoMovieEnginePhysicalSimulation.restoreCheckpoint(
      input,
      run,
      restored,
      start,
      [],
    );
    return restored;
  }
  const atTen: AutoMovieEnginePhysicsCache = restore(10);
  const atTwenty: AutoMovieEnginePhysicsCache = restore(20);
  const record: IAutoMoviePhysicalControllerCheckpoint =
    atTwenty.controllerCheckpoints[20]!;
  TestValidator.equals(
    "a restored capture is the run as it stood",
    {
      ten: JSON.stringify({
        contacts: atTen.contacts,
        ownership: atTen.ownership,
        recovery: atTen.recovery,
      }),
      twenty: JSON.stringify({
        contacts: atTwenty.contacts,
        ownership: atTwenty.ownership,
        recovery: atTwenty.recovery,
      }),
      record: JSON.stringify({
        active: record.active,
        softened: record.softened,
        released: record.released,
        balanceTargets: record.balanceTargets,
        settled: record.settled,
        still: record.still,
      }),
    },
    {
      ten,
      twenty,
      record: JSON.stringify({
        active: [
          [
            JSON.stringify([JSON.stringify(open.a), JSON.stringify(open.b)]),
            "open",
          ],
        ],
        softened: [["ball/root", 0.3]],
        released: ["ball"],
        balanceTargets: { ball: plan(20) },
        settled: { rock: { root: HELD } },
        still: [["ball", 3]],
      }),
    },
  );
}

/** A solver episode between the floor and the ball, sampled at these steps. */
function receipt(id: string, steps: number[]): IAutoMovieContactReceipt {
  return {
    id,
    source: "solver",
    start: steps[0]! / 120,
    end: steps.at(-1)! / 120,
    a: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
    b: { body: "ball", bone: "root", shape: "surface", material: "solid" },
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    impulse: steps.length,
    separation: 0,
    compression: 0,
    samples: steps.map(sample),
  };
}

/** One completed step's sample at a 120 Hz step. */
function sample(
  step: number,
): NonNullable<IAutoMovieContactReceipt["samples"]>[number] {
  return {
    start: step / 120,
    end: (step + 1) / 120,
    impulse: step,
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    separation: 0,
    compression: 0,
  };
}

/** A settled body's held record. */
const HELD: IAutoMoviePhysicalSegmentState = {
  position: { x: 1, y: 0.1, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  velocity: { x: 0, y: 0, z: 0 },
  angularVelocity: { x: 0, y: 0, z: 0 },
};
