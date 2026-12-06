import type { IAutoMoviePhysicalProfile, IAutoMovieRigidTransform } from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalSupportPoseLookup } from "./preparePhysicalSupportPoseLookup";

describe("preparePhysicalSupportPoseLookup", () => {
  const profile: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const lookup = preparePhysicalSupportPoseLookup(profile);
  const pose: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("passes a lookup through", () => {
    const read = (): IAutoMovieRigidTransform | undefined => pose;
    assert.equal(lookup(read), read);
  });

  test("reads native bodies in the profile's segment order", () => {
    const bodies: AutoMovieEngineXpbdBody[] = profile.segments.map(
      (_, index: number): AutoMovieEngineXpbdBody =>
        new AutoMovieEngineXpbdBody(index, true, { x: index, y: 0, z: 0 }, pose.rotation),
    );
    const read = lookup(bodies);
    const last: number = profile.segments.length - 1;
    assert.deepEqual(read(profile.segments[last]!.bone)?.position, { x: last, y: 0, z: 0 });
    assert.equal(read("tail"), undefined);
  });

  test("reads a record of poses by bone", () => {
    const read = lookup({ body: pose });
    assert.equal(read("body"), pose);
    assert.equal(read("tail"), undefined);
  });
});
