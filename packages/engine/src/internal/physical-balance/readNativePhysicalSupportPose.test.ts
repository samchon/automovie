import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNativePhysicalSupportPose } from "./readNativePhysicalSupportPose";

describe("readNativePhysicalSupportPose", () => {
  const profile: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const bodies: AutoMovieEngineXpbdBody[] = profile.segments.map(
    (_segment, index: number): AutoMovieEngineXpbdBody =>
      new AutoMovieEngineXpbdBody(
        index,
        true,
        { x: index, y: 0, z: 0 },
        { x: 0, y: 0, z: 0, w: 1 },
      ),
  );

  test("reads each profile bone's body by its segment slot", () => {
    const read = readNativePhysicalSupportPose(profile, bodies);
    profile.segments.forEach(({ bone }, index: number): void =>
      assert.deepEqual(read(bone)?.position, { x: index, y: 0, z: 0 }),
    );
  });

  test("reads no pose for a bone outside the profile", () => {
    assert.equal(readNativePhysicalSupportPose(profile, bodies)("tail"), undefined);
  });
});
