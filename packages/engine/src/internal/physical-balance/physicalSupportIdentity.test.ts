import type { IAutoMovieFootfallPattern } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalSupportIdentity } from "./physicalSupportIdentity";

describe("physicalSupportIdentity", () => {
  const limb: IAutoMovieFootfallPattern.ILimb = {
    bone: "foot",
    localPoint: { x: 0, y: -0.05, z: 0.1 },
    contacts: ["sole"],
    chain: ["thigh", "shin", "foot"],
    phase: 0,
    duty: 0.6,
    offset: { forward: 0, left: 0.1 },
    stride: [{ speed: 0, length: 0 }],
  };

  test("gives limbs of the same geometry one identity", () => {
    assert.equal(
      physicalSupportIdentity(limb),
      physicalSupportIdentity({ ...limb, phase: 0.5, duty: 0.4, chain: ["foot"] }),
    );
  });

  test("tells apart limbs that differ in bone, point or contacts", () => {
    const identity: string = physicalSupportIdentity(limb);
    assert.notEqual(identity, physicalSupportIdentity({ ...limb, bone: "hand" }));
    assert.notEqual(
      identity,
      physicalSupportIdentity({ ...limb, localPoint: { x: 0, y: 0, z: 0 } }),
    );
    assert.notEqual(identity, physicalSupportIdentity({ ...limb, contacts: [] }));
  });
});
