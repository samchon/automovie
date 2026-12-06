import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { readHullSegmentVolume } from "./readHullSegmentVolume";

describe("readHullSegmentVolume", () => {
  const o = { x: 0, y: 0, z: 0 };
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };

  test("reads six times the signed volume", () => {
    assert.equal(readHullSegmentVolume(o, x, y, z), 1);
    assert.equal(readHullSegmentVolume(o, y, x, z), -1);
    assert.equal(readHullSegmentVolume(o, x, y, { x: 2, y: 2, z: 0 }), 0);
  });
});
