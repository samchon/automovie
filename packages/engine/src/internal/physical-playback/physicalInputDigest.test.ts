import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalInputDigest } from "./physicalInputDigest";

describe("physicalInputDigest", () => {
  function input(): IAutoMoviePhysicalSimulationInput.IInput {
    return PhysicalFixtures.input(
      [PhysicalFixtures.body("ball", PhysicalFixtures.sphere(), 0.05)],
      0.05,
    );
  }

  it("is a deterministic digest of equal inputs", () => {
    assert.equal(physicalInputDigest(input()), physicalInputDigest(input()));
  });

  it("hashes omitted solver settings as their stated defaults", () => {
    assert.equal(
      physicalInputDigest(input()),
      physicalInputDigest({
        ...input(),
        substeps: 16,
        contactTolerance: 0.0001,
        contactFrequency: 240,
      }),
    );
  });

  it("changes with any sampled setting or target", () => {
    const base: string = physicalInputDigest(input());
    assert.notEqual(physicalInputDigest({ ...input(), floor: -9 }), base);
    const moved = input();
    moved.bodies[0]!.targets[3]!.strength = 1;
    assert.notEqual(physicalInputDigest(moved), base);
  });

  it("hashes a repeated target object as its structurally equal copies", () => {
    const shared = input();
    const target = shared.bodies[0]!.targets[0]!;
    shared.bodies[0]!.targets = shared.bodies[0]!.targets.map(() => target);
    const copied = input();
    copied.bodies[0]!.targets = copied.bodies[0]!.targets.map(() =>
      structuredClone(target),
    );
    assert.equal(physicalInputDigest(shared), physicalInputDigest(copied));
  });
});
