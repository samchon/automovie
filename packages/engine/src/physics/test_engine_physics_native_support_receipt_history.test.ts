import {
  AutoMovieEngineXpbdWorld,
  AutoMovieEnginePhysicalSimulation as Simulation,
  AutoMovieEnginePhysicalSupportCollector as Supports,
} from "@automovie/engine";
import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieContactReceipt as Receipt,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";

/**
 * Read compliant support from the causal receipt prefix.
 *
 * Scenarios:
 *
 * 1. A future zero-impulse sample leaves the preceding load visible before its
 *    second. At that second it suppresses the load. Another receipt expired
 *    earlier and never supports the limb, whatever its impulse.
 * 2. A native resume reconstructs the support index once from its restored
 *    prefix. Expired receipts remain in the ledger without being rescanned
 *    through the remaining native substeps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the causal boundary and native restore cost witness.
 * @evidence contracts/development/testing.md#behavioral-verification Reads synthetic receipt samples through the public support collector and resumes a short native bake through the public simulation entry.
 * @evidence contracts/development/testing.md#independent-expectations The exact sample start and expiry select the impulse witness. Stale sample access is counted by the fixture, independent of wall time.
 */
export async function test_engine_physics_native_support_receipt_history(): Promise<void> {
  const dt: number = 1 / 960;
  const profile = PhysicalFixtures.sphere(0.125, 0.001);
  const pattern: IAutoMovieFootfallPattern = {
    id: "single-patch",
    minimumSupports: 0,
    limbs: [
      {
        bone: "root",
        chain: ["root"],
        localPoint: { x: 0, y: -0.125, z: 0 },
        phase: 0,
        duty: 1,
        offset: { forward: 0, left: 0 },
        stride: [{ speed: 0, length: 0.1 }],
      },
    ],
  };
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
    x: 0,
    y: 0,
    z: 0,
  });
  const rigid = world.createBody(false, profile.segments[0]!.neutral);
  const read = Supports.prepareCollect({
    world,
    body: "pad",
    profile,
    pattern,
    segments: [rigid],
    colliders: [],
    dt,
  });
  const expired: Receipt = episode("expired", [sample(0, 0.125, 80, 9)]);
  const first: Receipt = episode("first", [
    sample(0.875, 1, 2, 3),
    sample(1, 1.125, 0, 4),
  ]);
  const second: Receipt = episode("second", [sample(0.875, 1, 1, 1)]);
  const receipts: Receipt[] = [expired, first, second];
  const prior = read(receipts, 1 - dt)[0];
  TestValidator.equals(
    "the latest causal positive samples remain in receipt order",
    prior?.samples.map(({ point }) => point.x),
    [3, 1],
  );
  const now = read(receipts, 1)[0];
  TestValidator.equals(
    "an eligible zero-impulse sample does not revive its preceding load",
    now?.samples.map(({ point }) => point.x),
    [1],
  );

  const duration: number = 6 / 120;
  const body: IAutoMoviePhysicalSimulationInput.IBody = PhysicalFixtures.body(
    "pad",
    profile,
    duration,
  );
  body.actuation = "internal";
  body.supportTracking = { pattern, stiffness: 1, damping: 1, maximumForce: 1 };
  for (const target of body.targets) target.strength = 1;
  const input = PhysicalFixtures.input([body], duration);
  input.substeps = 8;
  input.checkpointEvery = 2;
  const previous = await Simulation.compute(input);
  const checkpoint: IAutoMoviePhysicalControllerCheckpoint =
    previous.cache.controllerCheckpoints[2]!;
  let sampleReads: number = 0;
  const stale: Receipt[] = Array.from({ length: 32 }, (_, index): Receipt => {
    const samples: Receipt.ISample[] = [sample(0, 1 / 120, 4, index)];
    const receipt: Receipt = episode(`old-${index}`, samples);
    return {
      ...receipt,
      get samples(): Receipt.ISample[] {
        sampleReads++;
        return samples;
      },
    };
  });
  previous.cache.contacts.unshift(...stale);
  checkpoint.contactCount += stale.length;
  const edited: IAutoMoviePhysicalSimulationInput.IInput = structuredClone(
    input,
  );
  edited.bodies[0]!.targets[3]!.segments.root!.position.x = 0.001;
  const resumed = await Simulation.compute(edited, previous);
  TestValidator.predicate(
    "the checkpoint prefix is reused and stale receipts are read once",
    resumed.cache.frames[2] === previous.cache.frames[2] &&
      resumed.cache.contacts[0] === stale[0] &&
      sampleReads === stale.length,
  );
}

function sample(start: number, end: number, impulse: number, x: number): Receipt.ISample {
  return {
    start,
    end,
    impulse,
    appliedImpulse: { a: impulse, b: 0 },
    point: { x, y: 0, z: 0 },
    normal: { x: 0, y: -1, z: 0 },
    separation: 0,
    compression: 0,
  };
}

function episode(id: string, samples: Receipt.ISample[]): Receipt {
  return {
    id,
    source: "solver",
    start: samples[0]!.start,
    end: samples.at(-1)!.start,
    a: { body: "pad", bone: "root", shape: "surface", material: "solid" },
    b: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
    point: samples[0]!.point,
    normal: samples[0]!.normal,
    impulse: samples[0]!.impulse,
    separation: 0,
    compression: 0,
    samples,
  };
}
