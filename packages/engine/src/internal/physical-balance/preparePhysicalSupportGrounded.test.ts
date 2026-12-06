import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalSupportGrounded } from "./preparePhysicalSupportGrounded";

describe("preparePhysicalSupportGrounded", () => {
  const profile: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const limb = (contacts?: string[]): IAutoMovieFootfallPattern.ILimb => ({
    bone: "support-0",
    ...(contacts === undefined ? {} : { contacts }),
    chain: ["upper-0", "lower-0", "support-0"],
    phase: 0,
    duty: 0.5,
    offset: { forward: 0, left: 0 },
    stride: [{ speed: 0, length: 0 }],
  });
  const neutral = (lift: number) => (bone: string): IAutoMovieRigidTransform | undefined => {
    const segment = profile.segments.find((candidate) => candidate.bone === bone);
    return segment === undefined
      ? undefined
      : {
          position: { ...segment.neutral.position, y: segment.neutral.position.y + lift },
          rotation: segment.neutral.rotation,
        };
  };

  test("grounds a foot whose sole reaches the floor's contact skin", () => {
    // The 0.1 m sole box stands centred 0.05 m up, on the floor.
    assert.equal(preparePhysicalSupportGrounded(profile, limb(), 0)(neutral(0)), true);
    assert.equal(preparePhysicalSupportGrounded(profile, limb(), 0)(neutral(0.004)), true);
  });

  test("lifts a foot above the skin", () => {
    assert.equal(preparePhysicalSupportGrounded(profile, limb(), 0)(neutral(0.1)), false);
    assert.equal(preparePhysicalSupportGrounded(profile, limb(), -0.2)(neutral(0)), false);
  });

  test("reads the named contact carriers instead of the limb's own bone", () => {
    assert.equal(preparePhysicalSupportGrounded(profile, limb(["upper-0"]), 0)(neutral(0)), false);
    assert.equal(
      preparePhysicalSupportGrounded(profile, limb(["upper-0", "support-0"]), 0)(neutral(0)),
      true,
    );
  });

  test("grounds nothing without a pose", () => {
    assert.equal(preparePhysicalSupportGrounded(profile, limb(), 0)(() => undefined), false);
  });
});
