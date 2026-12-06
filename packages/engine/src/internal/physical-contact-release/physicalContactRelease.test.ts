import type {
  IAutoMovieContactReceipt as Receipt,
  IAutoMoviePhysicalSimulationInput as PhysicalInput,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalReleaseReceiptIndex } from "./preparePhysicalReleaseReceiptIndex";
import { prepareSamplePhysicalContactRelease } from "./prepareSamplePhysicalContactRelease";
import { releasePhysicalTrackingTarget } from "./releasePhysicalTrackingTarget";

describe("physical contact release", () => {
  it("binds the declaration and releases on the first causal impulse delivered to the body", () => {
    const body = receiving();
    const read = prepareSamplePhysicalContactRelease(body);
    body.releaseOnContact = undefined;
    const target = { ...body.targets[0]!, strength: 1 };
    const receipt = contact("stop-contact", [sample(0.5, 0, 1), sample(1, 1, 0)]);

    const prior = read(target, [receipt], 1 - 1 / 960, false);
    assert.equal(prior.released, false);
    assert.equal(prior.target, target);
    assert.equal(read(target, [receipt], 1, false).released, true);
    assert.equal(read(target, [], 1, true).target.strength, 0);
  });

  it("preserves target identity for geometry, positive gaps and sampled impulses after the window", () => {
    const body = receiving();
    const read = prepareSamplePhysicalContactRelease(body);
    const target = body.targets[0]!;
    const receipts: Receipt[] = [
      { ...contact("geometry", [sample(0.5, 1, 0)]), source: "geometric", impulse: null },
      contact("gap", [{ ...sample(0.5, 1, 0), separation: 0.01 }]),
      contact("late", [sample(1.1, 1, 0)]),
    ];
    const result = read(target, receipts, 2, false);
    assert.equal(result.released, false);
    assert.equal(result.target, target);
  });

  it("indexes the earliest qualified prefix sample across receipt order and collider sides", () => {
    const body = receiving();
    const target = { ...body.targets[0]!, strength: 1 };
    const first = contact("later", [sample(0.9, 1, 0)]);
    const legacy = { ...contact("aggregate", []), start: 0.75, samples: undefined };
    const swapped = contact("earlier", [sample(0.5, 1, 0), sample(0.6, 0, 1)]);
    [swapped.a, swapped.b] = [swapped.b, swapped.a];
    const index = preparePhysicalReleaseReceiptIndex([body], [first, legacy, swapped]);
    assert.ok(index);
    const read = index.prepare(body.id);
    assert.ok(read);

    assert.equal(index.prepare("stop"), undefined);
    assert.equal(read(target, [], 0.59, false).target, target);
    assert.equal(read(target, [], 0.6, false).released, true);
  });

  it("revises the current tail until a later native sample closes the frame", () => {
    const body = receiving();
    const target = { ...body.targets[0]!, strength: 1 };
    const samples = [sample(0.5, 1, 0)];
    const receipt = contact("active", samples);
    const index = preparePhysicalReleaseReceiptIndex([body], []);
    assert.ok(index);
    const read = index.prepare(body.id);
    assert.ok(read);

    index.note(receipt);
    assert.equal(read(target, [], 0.5 - 1e-6, false).released, false);
    assert.equal(read(target, [], 0.5, false).released, true);
    samples[0] = sample(0.5, 0, 1);
    index.note(receipt);
    assert.equal(read(target, [], 0.5, false).released, false);

    samples[0] = sample(0.5, 1, 0);
    index.note(receipt);
    samples.push(sample(0.75, 0, 1));
    index.note(receipt);
    assert.equal(read(target, [], 0.5, false).released, true);
  });

  it("withdraws ownership and default strength while preserving protective joint policy", () => {
    const original: PhysicalInput.ITarget = {
      ...receiving().targets[0]!,
      dynamicSegments: ["root"],
      strength: 1,
      jointStrength: { guard: 0.2 },
      releasedJointStrength: { guard: 0.8 },
    };
    const released = releasePhysicalTrackingTarget(original);
    assert.equal(released.dynamicSegments, undefined);
    assert.equal(released.strength, 0);
    assert.equal(released.jointStrength, original.releasedJointStrength);
    assert.deepEqual(original.dynamicSegments, ["root"]);
    assert.equal(original.strength, 1);
    const fallback = { ...original, releasedJointStrength: undefined };
    assert.equal(releasePhysicalTrackingTarget(fallback).jointStrength, original.jointStrength);
  });
});

function receiving(): PhysicalInput.IBody {
  return {
    ...PhysicalFixtures.body("pad", PhysicalFixtures.sphere(), 1),
    releaseOnContact: {
      start: 0.5,
      end: 1,
      shapes: ["surface"],
      otherBody: "stop",
      otherShapes: ["surface"],
    },
  };
}

const point = { x: 0, y: 0, z: 0 };
const normal = { x: 1, y: 0, z: 0 };

function contact(id: string, samples: Receipt.ISample[]): Receipt {
  return {
    id,
    source: "solver",
    a: { body: "pad", bone: "root", shape: "surface", material: "solid" },
    b: { body: "stop", bone: "root", shape: "surface", material: "solid" },
    start: 0.5,
    end: 1,
    point,
    normal,
    impulse: 2,
    separation: 0,
    compression: 0,
    samples,
  };
}

function sample(start: number, a: number, b: number): Receipt.ISample {
  return {
    start,
    end: start + 0.125,
    point,
    normal,
    impulse: a + b,
    appliedImpulse: { a, b },
    separation: 0,
    compression: 0,
  };
}
