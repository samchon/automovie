import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalSupportSegmentPose } from "./readPhysicalSupportSegmentPose";

describe("readPhysicalSupportSegmentPose", () => {
  const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const bodies: AutoMovieEngineXpbdBody[] = [
    new AutoMovieEngineXpbdBody(0, true, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }),
    new AutoMovieEngineXpbdBody(1, true, { x: -1, y: 0.5, z: 0 }, rotation),
  ];
  const read = readPhysicalSupportSegmentPose({ hip: 0, foot: 1 }, bodies);

  test("reads a bone's body pose through its slot", () => {
    const pose = read("foot")!;
    assert.deepEqual(pose.position, { x: -1, y: 0.5, z: 0 });
    assert.ok(Math.abs(pose.rotation.y - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(pose.rotation.w - Math.SQRT1_2) < 1e-12);
  });

  test("reads no pose for a bone without a slot or a body", () => {
    assert.equal(read("tail"), undefined);
    assert.equal(readPhysicalSupportSegmentPose({ tail: 4 }, bodies)("tail"), undefined);
  });
});
